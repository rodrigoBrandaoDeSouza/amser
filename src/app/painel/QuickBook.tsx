import { Field, Input, Select } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { blockTimeAction, manualBookingAction } from "./actions";

/** Formulários do botão "+": cliente que ligou ou chegou no balcão, e bloqueio de horário. */
export function QuickBook({
  services,
  pros,
  onlyPro,
  today,
  canBlockAll,
}: {
  services: { id: string; name: string; durationMinutes: number }[];
  pros: { id: string; displayName: string }[];
  onlyPro?: string;
  today: string;
  canBlockAll: boolean;
}) {
  return (
    <div className="space-y-5">
      <form action={manualBookingAction} className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Field label="Serviço">
            <Select name="serviceId" required>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.durationMinutes} min)</option>)}
            </Select>
          </Field>
        </div>
        <div className="col-span-2">
          <Field label="Profissional">
            <Select name="professionalId" defaultValue={onlyPro ?? ""}>
              {!onlyPro && <option value="">Quem estiver livre</option>}
              {pros.map((p) => <option key={p.id} value={p.id}>{p.displayName}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Dia"><Input type="date" name="date" defaultValue={today} required /></Field>
        <Field label="Horário"><Input type="time" name="time" step={300} required /></Field>
        <div className="col-span-2"><Field label="Nome"><Input name="name" autoComplete="off" required /></Field></div>
        <div className="col-span-2"><Field label="WhatsApp"><Input name="phone" inputMode="tel" placeholder="(11) 98888-7777" required /></Field></div>
        <label className="col-span-2 flex min-h-11 items-center gap-3 text-[15px]">
          <input type="checkbox" name="consent" defaultChecked className="size-5 accent-plum" /> Aceita lembretes no WhatsApp
        </label>
        <label className="col-span-2 -mt-2 flex min-h-11 items-center gap-3 text-[15px]">
          <input type="checkbox" name="skipDeposit" defaultChecked className="size-5 accent-plum" /> Sem sinal (paga no salão)
        </label>
        <SubmitButton className="col-span-2 w-full" pendingText="Agendando…">Agendar</SubmitButton>
      </form>

      <details className="group rounded-2xl border border-line">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-[15px] font-semibold">
          Bloquear um horário
          <span className="text-ink-faint transition group-open:rotate-90" aria-hidden>›</span>
        </summary>
        <form action={blockTimeAction} className="grid grid-cols-2 gap-3 px-4 pb-4">
          {canBlockAll && (
            <div className="col-span-2">
              <Field label="De quem">
                <Select name="professionalId">
                  <option value="">Todos (ex.: feriado)</option>
                  {pros.map((p) => <option key={p.id} value={p.id}>{p.displayName}</option>)}
                </Select>
              </Field>
            </div>
          )}
          <div className="col-span-2">
            <Field label="Motivo">
              <Select name="type">
                <option value="block">Bloqueio</option>
                <option value="vacation">Férias</option>
                <option value="holiday">Feriado</option>
              </Select>
            </Field>
          </div>
          <div className="col-span-2"><Field label="Dia"><Input type="date" name="date" defaultValue={today} required /></Field></div>
          <Field label="Das"><Input type="time" name="start" defaultValue="00:00" /></Field>
          <Field label="Até"><Input type="time" name="end" defaultValue="23:59" /></Field>
          <div className="col-span-2"><Field label="Observação (opcional)"><Input name="reason" maxLength={120} /></Field></div>
          <SubmitButton variant="secondary" className="col-span-2 w-full" pendingText="Bloqueando…">Bloquear</SubmitButton>
        </form>
      </details>
    </div>
  );
}
