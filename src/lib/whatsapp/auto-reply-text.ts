/**
 * Texto da resposta automática (puro: usado no servidor e na prévia do painel).
 * Variáveis: {nome} (primeiro nome do perfil do WhatsApp), {negocio} e {link}.
 */
export const AUTO_REPLY_MAX = 700;
export const AUTO_REPLY_COOLDOWNS = [
  { hours: 12, label: "12 horas" },
  { hours: 24, label: "1 dia" },
  { hours: 72, label: "3 dias" },
  { hours: 168, label: "7 dias" },
] as const;
export type AutoReplyMode = "always" | "outside_hours";

export const DEFAULT_AUTO_REPLY =
  "Oi, {nome}! Aqui é {negocio}. Recebemos sua mensagem e respondemos assim que possível.\n\nSe quiser agendar, escolha o dia e o horário por aqui: {link}";

/** Primeiro nome do perfil, só com letras (o nome do perfil é escolhido pelo próprio contato). */
function firstName(profileName: string | null) {
  const w = (profileName ?? "").trim().split(/\s+/)[0] ?? "";
  const clean = w.replace(/[^\p{L}'-]/gu, "").slice(0, 30);
  return clean.length >= 2 ? clean : null;
}

export function renderAutoReply(text: string, v: { profileName: string | null; business: string; link: string }) {
  const name = firstName(v.profileName);
  // Sem nome: "Oi, {nome}!" vira "Oi!".
  const withName = name ? text.replaceAll("{nome}", name) : text.replace(/[ \t]*,?[ \t]*\{nome\}/g, "");
  return withName.replaceAll("{negocio}", v.business).replaceAll("{link}", v.link).trim();
}
