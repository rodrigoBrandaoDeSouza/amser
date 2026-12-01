"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./nav/icons";

/**
 * Gaveta que sobe do rodapé no celular (janela centralizada no computador).
 * O conteúdo pode ter formulários com server actions: quando a ação redireciona
 * (?ok= / ?erro=), a URL muda e a gaveta fecha sozinha.
 */
export function Sheet({
  title,
  subtitle,
  trigger,
  triggerLabel,
  triggerClassName,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  trigger: ReactNode;
  /** Nome acessível do botão quando o conteúdo do gatilho não basta (ex.: só ícone). */
  triggerLabel?: string;
  triggerClassName?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const search = useSearchParams().toString();

  useEffect(() => {
    ref.current?.close();
  }, [pathname, search]);

  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={triggerLabel} className={triggerClassName} onClick={() => ref.current?.showModal()}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        className="sheet"
        aria-label={typeof title === "string" ? title : undefined}
        onClick={(e) => {
          // Toque fora do conteúdo (no fundo escurecido) fecha.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 sm:px-5 sm:pt-4">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden />
          <div className="mb-4 flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold tracking-tight">{title}</h2>
              {subtitle && <div className="mt-0.5 text-sm text-ink-soft">{subtitle}</div>}
            </div>
            <button type="button" onClick={() => ref.current?.close()} className="-mr-1 rounded-full p-2 text-ink-soft hover:bg-paper" aria-label="Fechar">
              <Icon name="close" className="size-5" />
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
