import Link from "next/link";
import { tenantDb } from "@/lib/db";
import { STATUS_LABEL } from "@/components/ui";
import { Icon } from "@/components/nav/icons";
import { dayBounds } from "@/lib/scheduling/availability";
import { addDays, formatTime, weekdayOf } from "@/lib/time";

const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
// Mesma leitura de cor da agenda do dia: faixa à esquerda pelo status.
const TONE: Record<string, string> = {
  aguardando_sinal: "border-honey bg-honey-wash",
  pendente: "border-plum bg-plum-wash",
  confirmado: "border-mint bg-mint-wash",
  concluido: "border-line bg-paper text-ink-soft",
  nao_compareceu: "border-alert bg-alert-wash text-alert",
  cancelado: "border-line bg-white text-ink-faint line-through",
};

/** Agenda semanal (§12): 7 colunas, segunda a domingo, com todos os profissionais filtrados. */
export async function WeekAgenda(props: { tenantId: string; tz: string; date: string; onlyPro?: string; unitFilter: string | null; title: string }) {
  const { tz, date, onlyPro, unitFilter } = props;
  const monday = addDays(date, -((weekdayOf(date) + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const start = dayBounds(days[0], tz).start;
  const end = dayBounds(days[6], tz).end;
  const db = tenantDb(props.tenantId);
  const [pros, appts, blocks] = await Promise.all([
    db.professional.findMany({ where: { active: true, ...(onlyPro ? { id: onlyPro } : {}), ...(unitFilter ? { unitId: unitFilter } : {}) }, orderBy: { displayName: "asc" } }),
    db.appointment.findMany({
      where: { startsAt: { gte: start, lt: end }, status: { notIn: ["expirado"] }, ...(onlyPro ? { professionalId: onlyPro } : {}), ...(unitFilter ? { unitId: unitFilter } : {}) },
      include: { customer: { select: { name: true } }, service: { select: { name: true } } },
      orderBy: { startsAt: "asc" },
    }),
    db.scheduleException.findMany({ where: { startsAt: { lt: end }, endsAt: { gt: start } } }),
  ]);
  const proName = new Map(pros.map((p) => [p.id, p.displayName]));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  const range = `${new Date(`${days[0]}T12:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC" })} a ${new Date(`${days[6]}T12:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`;
  const q = (d: string) => `/painel/agenda?visao=semana&data=${d}${unitFilter ? `&unidade=${unitFilter}` : ""}`;
  const active = appts.filter((a) => a.status !== "cancelado").length;

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        <Link href={q(addDays(monday, -7))} aria-label="Semana anterior" className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white">
          <Icon name="chevron-left" className="size-5" />
        </Link>
        <div className="min-w-0 flex-1 text-center">
          <h1 className="text-lg font-bold tracking-tight">{props.title}</h1>
          <p className="truncate text-sm text-ink-soft">{range} · {active === 1 ? "1 horário" : `${active} horários`}</p>
        </div>
        <Link href={q(addDays(monday, 7))} aria-label="Próxima semana" className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-white">
          <Icon name="chevron-right" className="size-5" />
        </Link>
      </div>
      {!days.includes(today) && (
        <Link href={q(today)} className="mb-4 flex min-h-11 items-center justify-center rounded-xl border border-line bg-white text-sm font-semibold">Voltar para esta semana</Link>
      )}

      {/* Celular: dias empilhados. Computador: 7 colunas. */}
      <ol className="space-y-2 lg:grid lg:grid-cols-7 lg:gap-2 lg:space-y-0">
        {days.map((d) => {
          const b = dayBounds(d, tz);
          const list = appts.filter((a) => a.startsAt >= b.start && a.startsAt < b.end);
          const dayBlocks = blocks.filter((x) => x.startsAt < b.end && x.endsAt > b.start && (!x.professionalId || proName.has(x.professionalId)));
          const isToday = d === today;
          const empty = !list.length && !dayBlocks.length;
          return (
            <li key={d} className={`rounded-2xl bg-white p-3 ring-1 lg:min-h-48 ${isToday ? "ring-2 ring-polish" : "ring-line"}`}>
              <Link
                href={`/painel/agenda?data=${d}${unitFilter ? `&unidade=${unitFilter}` : ""}`}
                className={`flex min-h-9 items-center justify-between gap-2 text-[15px] font-bold lg:text-sm ${empty ? "text-ink-faint" : ""}`}
              >
                <span>
                  {WD[weekdayOf(d)]} {d.slice(8)}/{d.slice(5, 7)}
                  {isToday && <span className="ml-1.5 text-polish">hoje</span>}
                </span>
                <span className="text-sm font-medium text-ink-faint lg:hidden">{empty ? "livre" : `${list.length} ›`}</span>
              </Link>
              {dayBlocks.map((x) => (
                <div key={x.id} className="mt-1 rounded-lg bg-paper px-2 py-1 text-xs text-ink-soft">
                  <span className="time">{formatTime(x.startsAt, tz)}–{formatTime(x.endsAt, tz)}</span> bloqueado · {x.professionalId ? proName.get(x.professionalId) : "todos"}
                </div>
              ))}
              {list.length > 0 && (
                <ul className="mt-1 space-y-1">
                  {list.map((a) => (
                    <li key={a.id} className={`flex gap-2 rounded-lg border-l-[3px] px-2 py-1.5 text-sm leading-tight lg:block lg:text-xs ${TONE[a.status] ?? ""}`} title={STATUS_LABEL[a.status]?.label}>
                      <span className="time w-11 shrink-0 font-bold">{formatTime(a.startsAt, tz)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{a.customer.name.split(" ")[0]}</span>
                        <span className="block truncate opacity-75">
                          {a.service.name}
                          {!onlyPro && pros.length > 1 ? ` · ${proName.get(a.professionalId)}` : ""}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
