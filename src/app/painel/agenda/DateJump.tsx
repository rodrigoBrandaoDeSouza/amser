"use client";

import { useRouter } from "next/navigation";

/** Escolher um dia no calendário do celular e ir direto para ele. */
export function DateJump({ date, hrefFor }: { date: string; hrefFor: string }) {
  const router = useRouter();
  return (
    <label className="relative flex min-h-11 items-center justify-center rounded-xl border border-line bg-white px-3 text-sm font-semibold">
      <span>Escolher dia</span>
      <input
        type="date"
        defaultValue={date}
        aria-label="Escolher dia"
        className="absolute inset-0 cursor-pointer opacity-0"
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            /* navegador sem showPicker: o toque já abre o seletor */
          }
        }}
        onChange={(e) => e.target.value && router.push(hrefFor.replace("__DATA__", e.target.value))}
      />
    </label>
  );
}
