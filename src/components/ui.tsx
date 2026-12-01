import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export { Button, Spinner, Skeleton } from "./Button";

export function LinkButton({ variant = "secondary", className, ...props }: ComponentProps<typeof Link> & { variant?: "primary" | "secondary" }) {
  return (
    <Link
      {...props}
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-[15px] font-semibold transition sm:min-h-10 sm:text-sm",
        variant === "primary" ? "bg-plum text-white hover:bg-plum-deep" : "border border-line bg-white text-ink hover:bg-paper",
        className,
      )}
    />
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

// 16px no celular: abaixo disso o iPhone dá zoom ao tocar no campo.
const inputCls =
  "block min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 text-base text-ink placeholder:text-ink-faint focus:border-plum focus:outline-none focus:ring-2 focus:ring-plum/15 sm:min-h-10 sm:text-sm";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={cx(inputCls, className)} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select {...props} className={cx(inputCls, className)} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea {...props} className={cx(inputCls, className)} />;
}

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-2xl border border-line bg-white p-4 sm:p-5", className)}>
      {(title || actions) && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-[17px] font-semibold tracking-tight text-ink">{title}</h2>}
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[15px] text-ink-soft">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

type Tone = "zinc" | "green" | "amber" | "red" | "blue";
const TONES: Record<Tone, string> = {
  zinc: "bg-paper text-ink-soft",
  green: "bg-mint-wash text-mint",
  amber: "bg-honey-wash text-honey",
  red: "bg-alert-wash text-alert",
  blue: "bg-plum-wash text-plum",
};

export function Badge({ tone = "zinc", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold", TONES[tone])}>{children}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="text-sm text-ink-soft">{label}</div>
      <div className="mt-1 text-2xl font-bold text-ink">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-soft">{hint}</div>}
    </div>
  );
}

/** Mensagens de retorno das server actions (?ok= / ?erro=). */
export function Flash({ ok, erro }: { ok?: string; erro?: string }) {
  if (!ok && !erro) return null;
  return (
    <div
      role={erro ? "alert" : "status"}
      className={cx("mb-4 rounded-xl px-3.5 py-2.5 text-sm font-medium", erro ? "bg-alert-wash text-alert" : "bg-mint-wash text-mint")}
    >
      {erro ?? ok}
    </div>
  );
}

export const STATUS_LABEL: Record<string, { label: string; tone: Tone }> = {
  aguardando_sinal: { label: "Aguardando sinal", tone: "amber" },
  pendente: { label: "Pendente", tone: "blue" },
  confirmado: { label: "Confirmado", tone: "green" },
  concluido: { label: "Concluído", tone: "zinc" },
  cancelado: { label: "Cancelado", tone: "red" },
  nao_compareceu: { label: "Faltou", tone: "red" },
  expirado: { label: "Expirado", tone: "zinc" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_LABEL[status] ?? { label: status, tone: "zinc" as const };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
