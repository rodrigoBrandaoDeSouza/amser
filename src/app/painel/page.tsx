import Link from "next/link";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { requireTenantUser } from "@/lib/auth/session";
import { Card, Flash, StatusBadge, Button, Badge } from "@/components/ui";
import { Icon } from "@/components/nav/icons";
import { flashParams, type SearchParams } from "@/lib/actions";
import { noShowMetrics, messageUsage, currentPeriod } from "@/lib/metrics";
import { formatBRL, maskPhone } from "@/lib/format";
import { dayBounds } from "@/lib/scheduling/availability";
import { formatTime, localDate } from "@/lib/time";
import { env } from "@/lib/env";
import { markRefundedAction, publishPageAction } from "./actions";

const ACTIVE = ["aguardando_sinal", "pendente", "confirmado"];

export default async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const { user, tenant, db } = await requireTenantUser({ allowStaff: true });
  if (user.role === "staff") redirect("/painel/agenda");
  const { ok, erro } = await flashParams(searchParams);
  const tz = tenant.timezone;
  const now = new Date();
  const todayIso = localDate(now, tz);
  const today = dayBounds(todayIso, tz);
  const period = currentPeriod(tz);

  const [todayAppts, metrics, usage, unconfirmed, refunds, checklist] = await Promise.all([
    db.appointment.findMany({
      where: { startsAt: { gte: today.start, lt: today.end }, status: { in: ["aguardando_sinal", "pendente", "confirmado", "concluido", "nao_compareceu"] } },
      include: { customer: true, service: true, professional: true, payments: true },
      orderBy: { startsAt: "asc" },
    }),
    noShowMetrics(tenant.id, period, tz),
    messageUsage(tenant.id),
    db.appointment.count({ where: { status: "pendente", confirmedPresenceAt: null, presenceDeadlineAt: { lt: now }, startsAt: { gt: now } } }),
    db.payment.findMany({ where: { needsRefund: true, refundedAt: null }, include: { appointment: { include: { customer: true } } } }),
    Promise.all([
      db.tenantBranding.count({ where: { status: "published" } }),
      db.service.count({ where: { active: true, professionals: { some: {} } } }),
      db.workingHour.count(),
      db.whatsappConnection.count({ where: { status: "connected" } }),
    ]),
  ]);
  const [hasTheme, hasServices, hasHours, hasWhatsapp] = checklist.map((n) => n > 0);
  const publicUrl = `${env().APP_URL}/${tenant.slug}`;
  const qr = tenant.status === "active" ? await QRCode.toDataURL(publicUrl, { margin: 1, width: 160 }) : null;
  const usagePct = Math.round(usage.ratio * 100);

  // Em andamento ou o próximo que ainda não começou.
  const open = todayAppts.filter((a) => ACTIVE.includes(a.status) && a.endsAt > now);
  const next = open[0];
  const later = open.slice(1);
  const done = todayAppts.filter((a) => !open.includes(a)).length;
  const nextIsNow = next && next.startsAt <= now;
  const nextPaid = next?.payments.find((p) => ["paid", "applied", "retained"].includes(p.status));

  const dayLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: tz }).format(now);
  const alerts = unconfirmed + refunds.length;

  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">Olá, {user.name.split(" ")[0]}</h1>
        <p className="text-[15px] text-ink-soft">{dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1)}</p>
      </div>
      <Flash ok={ok} erro={erro} />

      {tenant.status !== "active" && (
        <Card title="Falta pouco para publicar sua página" className="mb-5 border-honey/30 bg-honey-wash/40">
          <ul className="mb-4 space-y-1">
            {[
              [hasTheme, "Tema da marca publicado", "/painel/marca"],
              [hasServices, "Serviço ativo com profissional", "/painel/servicos"],
              [hasHours, "Horário de trabalho definido", "/painel/equipe"],
              [hasWhatsapp, "WhatsApp conectado (recomendado)", "/painel/integracoes"],
            ].map(([isDone, label, href]) => (
              <li key={String(label)}>
                <Link href={String(href)} className="flex min-h-11 items-center gap-3 text-[15px]">
                  <span className={"flex size-6 items-center justify-center rounded-full " + (isDone ? "bg-mint text-white" : "border-2 border-line bg-white")}>
                    {isDone && <Icon name="check" className="size-4" />}
                  </span>
                  <span className={isDone ? "text-ink-soft line-through decoration-ink-faint" : "font-medium"}>{String(label)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <form action={publishPageAction}>
            <Button type="submit" className="w-full sm:w-auto" disabled={!hasTheme || !hasServices || !hasHours}>Publicar página</Button>
          </form>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* O próximo atendimento é o centro da tela. */}
          {next ? (
            <section aria-labelledby="proximo" className="relative overflow-hidden rounded-2xl border border-line bg-white p-5">
              <span className="absolute inset-y-0 left-0 w-1.5 bg-polish" aria-hidden />
              <div id="proximo" className="text-sm font-semibold text-polish">{nextIsNow ? "Em atendimento agora" : "Próximo atendimento"}</div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="time text-5xl font-extrabold leading-none">{formatTime(next.startsAt, tz)}</span>
                <span className="time text-ink-soft">até {formatTime(next.endsAt, tz)}</span>
              </div>
              <div className="mt-3 text-xl font-bold tracking-tight">{next.customer.name}</div>
              <div className="text-[15px] text-ink-soft">{next.service.name} com {next.professional.displayName}</div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <StatusBadge status={next.status} />
                {next.confirmedPresenceAt && <Badge tone="green">Presença confirmada</Badge>}
                {nextPaid && <Badge tone="green">Sinal {formatBRL(nextPaid.amountCents)} pago</Badge>}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={`https://wa.me/${next.customer.phoneE164.replace("+", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line text-[15px] font-semibold hover:bg-paper"
                >
                  <Icon name="message" className="size-[18px]" /> WhatsApp
                </a>
                <Link href={`/painel/agenda?data=${todayIso}`} className="flex min-h-11 items-center justify-center rounded-xl bg-plum text-[15px] font-semibold text-white hover:bg-plum-deep">
                  Abrir na agenda
                </Link>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-dashed border-line bg-white p-5">
              <div className="text-lg font-bold tracking-tight">{todayAppts.length ? "Acabaram os atendimentos de hoje" : "Nenhum atendimento hoje"}</div>
              <p className="mt-1 text-[15px] text-ink-soft">Use o botão + para marcar um horário, ou veja os próximos dias na agenda.</p>
              <Link href="/painel/agenda" className="mt-3 inline-flex min-h-11 items-center font-semibold text-plum">Ver agenda</Link>
            </section>
          )}

          {later.length > 0 && (
            <section aria-labelledby="depois">
              <h2 id="depois" className="mb-2 text-[17px] font-semibold tracking-tight">Mais tarde hoje</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {later.map((a) => (
                  <li key={a.id}>
                    <Link href={`/painel/agenda?data=${todayIso}`} className="flex min-h-14 items-center gap-3 px-4 py-2.5 hover:bg-paper">
                      <span className="time w-14 shrink-0 text-lg font-bold">{formatTime(a.startsAt, tz)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{a.customer.name}</span>
                        <span className="block truncate text-sm text-ink-soft">{a.service.name} · {a.professional.displayName}</span>
                      </span>
                      {a.status === "aguardando_sinal" ? <Badge tone="amber">Sem sinal</Badge> : a.confirmedPresenceAt ? <Badge tone="green">Confirmou</Badge> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {done > 0 && <p className="text-sm text-ink-soft">{done} {done === 1 ? "atendimento já terminou" : "atendimentos já terminaram"} hoje.</p>}
        </div>

        <div className="space-y-5">
          {alerts > 0 && (
            <section className="rounded-2xl border border-honey/30 bg-honey-wash p-4">
              <h2 className="mb-2 flex items-center gap-2 text-[17px] font-semibold tracking-tight text-honey">
                <Icon name="alert" className="size-5" /> Precisa da sua atenção
              </h2>
              <ul className="space-y-3 text-[15px]">
                {unconfirmed > 0 && (
                  <li>
                    <Link href="/painel/agenda" className="font-medium underline decoration-honey/40 underline-offset-2">
                      {unconfirmed === 1 ? "1 cliente não confirmou presença no prazo" : `${unconfirmed} clientes não confirmaram presença no prazo`}
                    </Link>
                  </li>
                )}
                {refunds.map((p) => (
                  <li key={p.id}>
                    Devolver {formatBRL(p.amountCents)} para {p.appointment.customer.name} ({maskPhone(p.appointment.customer.phoneE164)}) pelo painel do seu provedor de Pix.
                    <form action={markRefundedAction.bind(null, p.id)} className="mt-2"><Button variant="secondary" type="submit" className="w-full">Já devolvi</Button></form>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="mes">
            <h2 id="mes" className="mb-2 text-[17px] font-semibold tracking-tight">Faltas e sinais este mês</h2>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line">
              {[
                ["Faltas", metrics.noShowRate === null ? "—" : `${Math.round(metrics.noShowRate * 100)}%`, `${metrics.noShows} de ${metrics.finished} atendimentos`],
                ["Sinais recebidos", formatBRL(metrics.depositsReceivedCents), null],
                ["Sinais retidos", formatBRL(metrics.retainedDepositsCents), "faltas e cancelamentos em cima da hora"],
                ["Horários reaproveitados", `${metrics.reoccupiedSlots} de ${metrics.releasedSlots}`, metrics.reoccupiedValueCents ? `${formatBRL(metrics.reoccupiedValueCents)} remarcados` : "vagas que voltaram para a agenda"],
              ].map(([label, value, hint]) => (
                <div key={label} className="bg-white p-3.5">
                  <dt className="text-sm text-ink-soft">{label}</dt>
                  <dd className="mt-0.5 text-xl font-bold">{value}</dd>
                  {hint && <dd className="mt-0.5 text-xs leading-snug text-ink-soft">{hint}</dd>}
                </div>
              ))}
            </dl>
          </section>

          <Card title="WhatsApp do mês">
            <div className="mb-1.5 flex justify-between text-[15px]">
              <span>{usage.sent} de {usage.quota} mensagens</span>
              <span className="time font-semibold">{usagePct}%</span>
            </div>
            <div className="h-2 rounded-full bg-paper">
              <div className={`h-2 rounded-full ${usagePct >= 100 ? "bg-alert" : usagePct >= 80 ? "bg-honey" : "bg-mint"}`} style={{ width: `${Math.min(100, usagePct)}%` }} />
            </div>
            {usagePct >= 80 && (
              <p className="mt-2 text-sm text-honey">
                {usagePct >= 100 ? "Franquia atingida. As mensagens continuam saindo; falaremos com você antes de qualquer cobrança extra." : "Você está perto do limite da franquia."}
              </p>
            )}
          </Card>

          {qr && (
            <Card title="Link para a bio">
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="QR code da sua página" className="size-24 shrink-0 rounded-lg" />
                <a href={publicUrl} target="_blank" className="min-w-0 break-all text-[15px] font-medium text-plum underline underline-offset-2">{publicUrl.replace(/^https?:\/\//, "")}</a>
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
