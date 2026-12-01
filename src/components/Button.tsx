"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** Indicador de carregamento. Herda a cor do texto. */
export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cx("spinner size-4 shrink-0", className)} role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Bloco cinza animado que ocupa o lugar do conteúdo enquanto ele carrega. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden className={cx("skeleton", className)} style={style} />;
}

export function Button({
  variant = "primary",
  className,
  loading,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "danger" | "ghost"; loading?: boolean }) {
  // Dentro de um <form action={serverAction}>, o botão clicado mostra o spinner sozinho
  // e os demais ficam desabilitados até a resposta.
  const { pending } = useFormStatus();
  const [clicked, setClicked] = useState(false);
  const ref = useRef(pending);
  useEffect(() => {
    if (ref.current && !pending) setClicked(false);
    ref.current = pending;
  }, [pending]);
  const isSubmit = (props.type ?? "submit") === "submit";
  const busy = loading ?? (pending && clicked);
  return (
    <button
      {...props}
      onClick={(e) => {
        if (isSubmit) setClicked(true);
        props.onClick?.(e);
      }}
      disabled={busy || (isSubmit && pending) || props.disabled}
      aria-busy={busy || undefined}
      className={cx(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-[15px] font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:text-sm",
        busy && "disabled:opacity-80",
        variant === "primary" && "bg-plum text-white hover:bg-plum-deep",
        variant === "secondary" && "border border-line bg-white text-ink hover:bg-paper",
        variant === "danger" && "border border-alert/25 bg-white text-alert hover:bg-alert-wash",
        variant === "ghost" && "text-ink-soft hover:bg-plum-wash hover:text-ink",
        className,
      )}
    >
      {busy && <Spinner />}
      {children}
    </button>
  );
}

