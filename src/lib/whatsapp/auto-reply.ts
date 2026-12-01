import type { WhatsappConnection } from "@prisma/client";
import { prisma, tenantDb } from "../db";
import { audit } from "../audit";
import { env } from "../env";
import { Errors } from "../errors";
import { hmacSha256Hex } from "../crypto";
import { wallParts } from "../time";
import { credentialsOf } from "./service";
import { whatsappProvider } from "./provider";
import { AUTO_REPLY_COOLDOWNS, AUTO_REPLY_MAX, renderAutoReply, type AutoReplyMode } from "./auto-reply-text";

/**
 * Resposta automática a quem escreve para o número da empresa (ADR 0017).
 * Não é chatbot: é um texto fixo, livre (a pessoa abriu a janela de 24h ao
 * escrever, então não precisa de template), enviado no máximo uma vez por
 * contato a cada N horas.
 */

export interface AutoReplySettings {
  enabled: boolean;
  mode: AutoReplyMode;
  text: string;
  cooldownHours: number;
}

export async function saveAutoReplySettings(tenantId: string, actorId: string, s: AutoReplySettings) {
  const text = s.text.replace(/\r\n/g, "\n").trim();
  if (text.length > AUTO_REPLY_MAX) throw Errors.validation(`A resposta pode ter até ${AUTO_REPLY_MAX} caracteres`);
  if (s.enabled && !text) throw Errors.validation("Escreva a resposta antes de ligar");
  if (s.mode !== "always" && s.mode !== "outside_hours") throw Errors.validation("Escolha quando responder");
  if (!AUTO_REPLY_COOLDOWNS.some((c) => c.hours === s.cooldownHours)) throw Errors.validation("Intervalo inválido");
  const data = { autoReplyEnabled: s.enabled, autoReplyMode: s.mode, autoReplyText: text || null, autoReplyCooldownHours: s.cooldownHours };
  const db = tenantDb(tenantId);
  const conn = await db.whatsappConnection.findFirst({});
  if (conn) await db.whatsappConnection.update({ where: { id: conn.id }, data });
  else await db.whatsappConnection.create({ data: { tenantId, provider: whatsappProvider().name, status: "pending", ...data } });
  await audit({ tenantId, actorId, action: "whatsapp.auto_reply", resource: `tenant:${tenantId}`, meta: { enabled: s.enabled, mode: s.mode, cooldownHours: s.cooldownHours } });
}

/** Link da página de agendamento (o mesmo do "Link para a bio" no Início). */
export function bookingLink(slug: string) {
  return `${env().APP_URL.replace(/\/$/, "")}/${slug}`;
}

/**
 * A empresa está atendendo agora? Sim se algum profissional ativo tem expediente
 * neste instante (no fuso da unidade dele) e não está de folga/bloqueado. Um
 * bloqueio para todos (ex.: feriado) fecha a empresa inteira.
 */
export async function isOpenNow(tenantId: string, now: Date) {
  const db = tenantDb(tenantId);
  const [pros, exceptions] = await Promise.all([
    db.professional.findMany({ where: { active: true, unit: { active: true } }, include: { unit: { select: { timezone: true } }, workingHours: true } }),
    db.scheduleException.findMany({ where: { startsAt: { lte: now }, endsAt: { gt: now } } }),
  ]);
  if (exceptions.some((e) => !e.professionalId)) return false;
  const away = new Set(exceptions.map((e) => e.professionalId));
  return pros.some((p) => {
    if (away.has(p.id)) return false;
    const w = wallParts(now, p.unit.timezone);
    const hhmm = `${String(w.hour).padStart(2, "0")}:${String(w.minute).padStart(2, "0")}`;
    return p.workingHours.some((h) => h.weekday === w.weekday && h.startTime <= hhmm && hhmm < h.endTime);
  });
}

/** Chave do contato: HMAC do número (não guardamos o número de quem não é cliente). */
function contactHash(tenantId: string, phoneE164: string) {
  return hmacSha256Hex(env().SESSION_SECRET, `auto-reply:${tenantId}:${phoneE164}`);
}

/**
 * Envia a resposta automática, se couber. Chamado pelo webhook para mensagens
 * de texto ou mídia (não para botões, reações nem "SAIR"). Nunca lança erro.
 */
export async function maybeAutoReply(
  conn: WhatsappConnection,
  msg: { fromPhone: string; profileName: string | null },
  now = new Date(),
): Promise<boolean> {
  try {
    if (!conn.autoReplyEnabled || !conn.autoReplyText?.trim() || conn.status !== "connected") return false;
    const db = tenantDb(conn.tenantId);
    const customer = await db.customer.findFirst({ where: { phoneE164: msg.fromPhone }, select: { optedOutAt: true } });
    if (customer?.optedOutAt) return false; // pediu para não receber mensagens automáticas
    if (conn.autoReplyMode === "outside_hours" && (await isOpenNow(conn.tenantId, now))) return false;

    // Reserva atômica: só um envio por contato dentro do intervalo, mesmo com webhooks simultâneos.
    const hash = contactHash(conn.tenantId, msg.fromPhone);
    const cutoff = new Date(now.getTime() - conn.autoReplyCooldownHours * 3600_000);
    const claimed = await prisma.$executeRaw`
      INSERT INTO whatsapp_auto_replies (tenant_id, contact_hash, last_sent_at) VALUES (${conn.tenantId}, ${hash}, ${now})
      ON CONFLICT (tenant_id, contact_hash) DO UPDATE SET last_sent_at = EXCLUDED.last_sent_at
      WHERE whatsapp_auto_replies.last_sent_at <= ${cutoff}`;
    if (!claimed) return false;

    const tenant = await prisma.tenant.findUniqueOrThrow({ where: { id: conn.tenantId }, select: { name: true, slug: true } });
    const text = renderAutoReply(conn.autoReplyText, { profileName: msg.profileName, business: tenant.name, link: bookingLink(tenant.slug) });
    try {
      await whatsappProvider().sendText({ ...credentialsOf(conn), toE164: msg.fromPhone, text });
      return true;
    } catch (err) {
      // Não enviou: libera a reserva para tentar na próxima mensagem.
      await prisma.whatsappAutoReply.deleteMany({ where: { tenantId: conn.tenantId, contactHash: hash, lastSentAt: now } });
      console.error("[whatsapp:auto-reply]", err instanceof Error ? err.message : err);
      return false;
    }
  } catch (err) {
    console.error("[whatsapp:auto-reply]", err instanceof Error ? err.message : err);
    return false;
  }
}

/** Retenção: o registro só serve para o intervalo entre respostas (máx. 7 dias). */
export async function purgeAutoReplyLog(now = new Date()) {
  const r = await prisma.whatsappAutoReply.deleteMany({ where: { lastSentAt: { lt: new Date(now.getTime() - 30 * 86400_000) } } });
  return r.count;
}
