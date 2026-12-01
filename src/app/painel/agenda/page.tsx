import Link from "next/link";
import { requireTenantUser } from "@/lib/auth/session";
import { Badge, Button, Flash, Input, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { Sheet } from "@/components/Sheet";
import { Icon } from "@/components/nav/icons";
import { flashParams, type SearchParams } from "@/lib/actions";
import { dayBounds } from "@/lib/scheduling/availability";
import { addDays, formatTime, isValidDate, localDate } from "@/lib/time";
import { formatBRL, maskPhone } from "@/lib/format";
import { appointmentAction, deleteBlockAction, rescheduleStaffAction } from "../actions";
import { can } from "@/lib/auth/permissions";
import { WeekAgenda } from "./WeekAgenda";
import { DateJump } from "./DateJump";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const BLOCK_LABEL: Record<string, string> = { holiday: "Feriado", vacation: "Férias", block: "Bloqueio" };

export default async function AgendaPage({ searchParams }: { searchParams: SearchParams }) {
  const { user, tenant, db, professional } = await requireTenantUser({ allowStaff: true });
  const { ok, erro, get } = await flashParams(searchParams);
  const tz = tenant.timezone;
  const now = new Date();
  const today = localDate(now, tz);
  const date = isValidDate(get("data") ?? "") ? get("data")! : today;
  const bounds = dayBounds(date, tz);
  // Staff vê só a própria agenda, a menos que tenha a permissão "ver todas".
  const onlyPro = professional && !can(user, "viewAllAgendas") ? professional.id : undefined;
  const canManage = can(user, "manageBookings");
  const units = await db.unit.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const unitFilter = units.some((u) => u.id === get("unidade")) ? get("unidade")! : null;
  const view = get("visao") === "semana" ? "semana" : "dia";

  const href = (p: { data?: string; visao?: string; pro?: string | null; unidade?: string | null }) => {
    const q = new URLSearchParams();
    q.set("data", p.data ?? date);
    if ((p.visao ?? view) === "semana") q.set("visao", "semana");
    const u = p.unidade === undefined ? unitFilter : p.unidade;
    if (u) q.set("unidade", u);
    const pr = p.pro === undefined ? get("pro") : p.pro;
    if (pr) q.set("pro", pr);
    return `/painel/agenda?${q.toString()}`;
  };

  const viewToggle = (
    <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-line" role="group" aria-label="Visão">
      {(["dia", "semana"] as const).map((v) => (
        <Link
          key={v}
          href={href({ visao: v })}
          aria-current={view === v ? "page" : undefined}
          className={`flex min-h-9 items-center rounded-lg px-4 text-sm font-semibold capitalize ${view === v ? "bg-plum text-white" : "text-ink-soft"}`}
        >
          {v}
        </Link>
      ))}
    </div>
  );

  if (view === "semana") {
    return (
      <>
        <div className="mb-4">{viewToggle}</div>
        <WeekAgenda tenantId={tenant.id} tz={tz} date={date} onlyPro={onlyPro} unitFilter={unitFilter} title={onlyPro ? "Minha semana" : "Semana"} />
      </>
    );
  }

  const pros = await db.professional.findMany({
    where: { active: true, ...(onlyPro ? { id: onlyPro } : {}), ...(unitFilter ? { unitId: unitFilter } : {}) },
    orderBy: { displayName: "asc" },
  });
  const proFilter = pros.some((p) => p.id === get("pro")) ? get("pro")! : null;
  const shown = proFilter ? pros.filter((p) => p.id === proFilter) : pros;
  const shownIds = shown.map((p) => p.id);
  const proName = new Map(pros.map((p) => [p.id, p.displayName]));

  const [appts, blocks] = await Promise.all([
    db.appointment.findMany({
      where: { startsAt: { gte: bounds.start, lt: bounds.end }, status: { notIn: ["expirado"] }, professionalId: { in: shownIds } },
      include: { customer: true, service: true, payments: true },
      orderBy: { startsAt: "asc" },
    }),
    db.scheduleException.findMany({
      where: { startsAt: { lt: bounds.end }, endsAt: { gt: bounds.start }, OR: [{ professionalId: null }, { professionalId: { in: shownIds } }] },
    }),
  ]);

  const back = href({});
  const isToday = date === today;
  const dayLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
  const showPro = shown.length > 1;

  type Row =
    | { kind: "appt"; at: Date; a: (typeof appts)[number] }
    | { kind: "block"; at: Date; b: (typeof blocks)[number] }
    | { kind: "now"; at: Date };
  const rows: Row[] = [
    ...appts.map((a) => ({ kind: "appt" as const, at: a.startsAt, a })),
    ...blocks.map((b) => ({ kind: "block" as const, at: b.startsAt < bounds.start ? bounds.start : b.startsAt, b })),
  ].sort((x, y) => x.at.getTime() - y.at.getTime());
  if (isToday) {
    const i = rows.findIndex((r) => r.at > now);
    rows.splice(i === -1 ? rows.length : i, 0, { kind: "now", at: now });
  }
  const booked = appts.filter((a) => a.status !== "cancelado").length;

  return (
    <div className="max-w-3xl">
      {/* Navegação por dia */}
      <div className="mb-4 space-y-3">
        <div className="flex items-center gap-2">
          <Link href={href({ data: addDays(date, -1) })} aria-label="Dia anterior" className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white">
            <Icon name="chevron-left" className="size-5" />
          </Link>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate text-lg font-bold tracking-tight">
              <span className="sr-only">{user.role === "staff" ? "Minha agenda" : "Agenda"}: </span>
              {isToday ? "Hoje" : cap(dayLabel.split(",")[0])}
            </h1>
            <p className="truncate text-sm text-ink-soft">{isToday ? cap(dayLabel) : dayLabel.split(", ")[1]} · {booked === 0 ? "livre" : booked === 1 ? "1 horário" : `${booked} horários`}</p>
          </div>
          <Link href={href({ data: addDays(date, 1) })} aria-label="Próximo dia" className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white">
            <Icon name="chevron-right" className="size-5" />
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {viewToggle}
          <div className="ml-auto flex gap-2">
            {!isToday && <Link href={href({ data: today })} className="flex min-h-11 items-center rounded-xl border border-line bg-white px-3 text-sm font-semibold">Hoje</Link>}
            <DateJump date={date} hrefFor={href({ data: "__DATA__" })} />
          </div>
        </div>
        {(pros.length > 1 || (units.length > 1 && !onlyPro)) && (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrar">
            {units.length > 1 && !onlyPro && (
              <>
                {[{ id: null, name: "Todas as unidades" }, ...units].map((u) => (
                  <Link
                    key={u.id ?? "all"}
                    href={href({ unidade: u.id, pro: null })}
                    aria-current={unitFilter === u.id ? "true" : undefined}
                    className={`flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${unitFilter === u.id ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-line"}`}
                  >
                    {u.name}
                  </Link>
                ))}
                <span className="w-px shrink-0 bg-line" aria-hidden />
              </>
            )}
            {pros.length > 1 &&
              [{ id: null, displayName: "Todas" }, ...pros].map((p) => (
                <Link
                  key={p.id ?? "all"}
                  href={href({ pro: p.id })}
                  aria-current={proFilter === p.id ? "true" : undefined}
                  className={`flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold ${proFilter === p.id ? "bg-plum text-white" : "bg-white text-ink-soft ring-1 ring-line"}`}
                >
                  {p.displayName}
                </Link>
              ))}
          </div>
        )}
      </div>

      <Flash ok={ok} erro={erro} />

      {rows.filter((r) => r.kind !== "now").length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-10 text-center">
          <p className="text-lg font-bold tracking-tight">Dia livre</p>
          <p className="mt-1 text-[15px] text-ink-soft">{canManage ? "Toque no + para marcar um horário ou bloquear a agenda." : "Nenhum horário marcado neste dia."}</p>
        </div>
      ) : (
        <ol className="space-y-2">
          {rows.map((r) => {
            if (r.kind === "now") {
              return (
                <li key="now" className="flex items-center gap-2 py-1" aria-label={`Agora, ${formatTime(now, tz)}`}>
                  <span className="time w-14 shrink-0 text-right text-sm font-bold text-polish">{formatTime(now, tz)}</span>
                  <span className="size-2.5 shrink-0 rounded-full bg-polish" aria-hidden />
                  <span className="h-0.5 flex-1 bg-polish" aria-hidden />
                </li>
              );
            }
            if (r.kind === "block") {
              const b = r.b;
              return (
                <li key={b.id} className="flex gap-3">
                  <div className="w-14 shrink-0 pt-3 text-right">
                    <div className="time font-bold text-ink-soft">{formatTime(r.at, tz)}</div>
                  </div>
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-[repeating-linear-gradient(135deg,var(--color-paper)_0_8px,white_8px_16px)] px-4 py-3 ring-1 ring-line">
                    <Icon name="ban" className="size-4 shrink-0 text-ink-faint" />
                    <div className="min-w-0 flex-1 text-sm">
                      <span className="font-semibold">{BLOCK_LABEL[b.type] ?? "Bloqueio"}</span>{" "}
                      <span className="time text-ink-soft">até {formatTime(b.endsAt, tz)}</span>
                      <div className="truncate text-ink-soft">{b.professionalId ? proName.get(b.professionalId) : "Todos"}{b.reason ? ` · ${b.reason}` : ""}</div>
                    </div>
                    {user.role === "owner" && (
                      <form action={deleteBlockAction.bind(null, b.id, back)}>
                        <button className="min-h-11 px-2 text-sm font-semibold text-plum">Remover</button>
                      </form>
                    )}
                  </div>
                </li>
              );
            }
            const a = r.a;
            const active = a.status === "pendente" || a.status === "confirmado";
            const paid = a.payments.find((x) => ["paid", "applied", "retained"].includes(x.status));
            const late = a.status === "pendente" && !a.confirmedPresenceAt && a.presenceDeadlineAt && a.presenceDeadlineAt < now;
            const current = isToday && a.startsAt <= now && a.endsAt > now && active;
            const off = a.status === "cancelado" || a.status === "nao_compareceu";
            const wa = `https://wa.me/${a.customer.phoneE164.replace("+", "")}`;
            return (
              <li key={a.id} className={`flex gap-3 ${off ? "opacity-55" : ""}`}>
                <div className="w-14 shrink-0 pt-3 text-right">
                  <div className={`time text-lg font-bold leading-none ${current ? "text-polish" : ""}`}>{formatTime(a.startsAt, tz)}</div>
                  <div className="time mt-1 text-xs text-ink-faint">{formatTime(a.endsAt, tz)}</div>
                </div>
                <Sheet
                  title={a.customer.name}
                  subtitle={<span className="time">{formatTime(a.startsAt, tz)}–{formatTime(a.endsAt, tz)} · {a.service.name}</span>}
                  triggerClassName={`relative block min-w-0 flex-1 rounded-2xl bg-white px-4 py-3 text-left ring-1 transition active:scale-[0.99] ${current ? "ring-2 ring-polish" : "ring-line hover:ring-ink-faint"}`}
                  trigger={
                    <>
                      <span className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${a.status === "confirmado" ? "bg-mint" : a.status === "aguardando_sinal" || late ? "bg-honey" : a.status === "pendente" ? "bg-plum" : "bg-line"}`} aria-hidden />
                      <span className={`block truncate text-[16px] font-semibold ${a.status === "cancelado" ? "line-through" : ""}`}>{a.customer.name}</span>
                      <span className="block truncate text-sm text-ink-soft">
                        {a.service.name}
                        {showPro ? ` · ${proName.get(a.professionalId)}` : ""}
                      </span>
                      <span className="mt-1.5 flex flex-wrap gap-1">
                        <StatusBadge status={a.status} />
                        {a.confirmedPresenceAt && <Badge tone="green">Confirmou presença</Badge>}
                        {late && <Badge tone="amber">Não confirmou</Badge>}
                        {paid && <Badge tone="blue">Sinal {formatBRL(paid.amountCents)}</Badge>}
                      </span>
                    </>
                  }
                >
                  <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[15px]">
                    <div><dt className="text-sm text-ink-soft">Profissional</dt><dd className="font-medium">{proName.get(a.professionalId)}</dd></div>
                    <div><dt className="text-sm text-ink-soft">Valor</dt><dd className="font-medium">{formatBRL(a.priceSnapshotCents)}</dd></div>
                    <div><dt className="text-sm text-ink-soft">WhatsApp</dt><dd className="font-medium">{maskPhone(a.customer.phoneE164)}</dd></div>
                    <div><dt className="text-sm text-ink-soft">Sinal</dt><dd className="font-medium">{paid ? `${formatBRL(paid.amountCents)} pago` : a.status === "aguardando_sinal" ? "Aguardando Pix" : "Sem sinal"}</dd></div>
                    <div className="col-span-2 flex flex-wrap gap-1">
                      <StatusBadge status={a.status} />
                      {a.confirmedPresenceAt && <Badge tone="green">Confirmou presença</Badge>}
                      {a.source === "manual" && <Badge>Marcado no salão</Badge>}
                    </div>
                  </dl>

                  <div className="grid grid-cols-2 gap-2">
                    {active && canManage && (
                      <>
                        <form action={appointmentAction.bind(null, a.id, "concluido", back)} className="col-span-2">
                          <Button type="submit" className="w-full"><Icon name="check" className="size-[18px]" /> Atendimento feito</Button>
                        </form>
                        <form action={appointmentAction.bind(null, a.id, "nao_compareceu", back)}>
                          <Button variant="secondary" type="submit" className="w-full">Faltou</Button>
                        </form>
                      </>
                    )}
                    <a href={wa} target="_blank" rel="noopener noreferrer" className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line text-[15px] font-semibold hover:bg-paper ${active && canManage ? "" : "col-span-2"}`}>
                      <Icon name="message" className="size-[18px]" /> WhatsApp
                    </a>
                    {active && canManage && !a.confirmedPresenceAt && (
                      <form action={appointmentAction.bind(null, a.id, "confirmar", back)} className="col-span-2">
                        <Button variant="ghost" type="submit" className="w-full">Marcar presença confirmada</Button>
                      </form>
                    )}
                  </div>

                  {active && canManage && (
                    <>
                      <details className="group mt-3 rounded-2xl border border-line">
                        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-[15px] font-semibold">
                          Remarcar
                          <span className="text-ink-faint transition group-open:rotate-90" aria-hidden>›</span>
                        </summary>
                        <form action={rescheduleStaffAction.bind(null, a.id, back)} className="grid grid-cols-2 gap-2 px-4 pb-4">
                          <Input type="date" name="date" defaultValue={date} required aria-label="Novo dia" />
                          <Input type="time" name="time" step={300} required aria-label="Novo horário" />
                          <SubmitButton variant="secondary" className="col-span-2 w-full" pendingText="Remarcando…">Remarcar</SubmitButton>
                        </form>
                      </details>
                      {/* Dois toques para cancelar: evita cancelar sem querer no celular. */}
                      <details className="group mt-3">
                        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center rounded-xl text-[15px] font-semibold text-alert group-open:hidden">
                          Cancelar agendamento
                        </summary>
                        <div className="rounded-2xl bg-alert-wash p-4">
                          <p className="mb-3 text-[15px]">Cancelar o horário de {a.customer.name}? O horário volta a ficar livre na agenda.</p>
                          <form action={appointmentAction.bind(null, a.id, "cancelar", back)}>
                            <Button variant="danger" type="submit" className="w-full">Sim, cancelar</Button>
                          </form>
                        </div>
                      </details>
                    </>
                  )}
                </Sheet>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
