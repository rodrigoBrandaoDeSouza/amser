import Link from "next/link";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";

/** Nome da empresa dona do produto Amser; LEGAL_NAME traz a razão social exata. */
export const COMPANY_NAME = "Bransys Sistemas";

/** Dados da empresa responsável pelo Amser, vindos do .env (LEGAL_*). */
export function companyInfo() {
  const e = env();
  return { name: e.LEGAL_NAME || COMPANY_NAME, cnpj: e.LEGAL_CNPJ, email: e.LEGAL_EMAIL };
}

/** Para as páginas legais: sem um e-mail de contato real, a página não vai ao ar. */
export function legalInfo() {
  const l = companyInfo();
  if (!l.email) notFound();
  return { ...l, email: l.email };
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  const l = legalInfo();
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <nav className="mb-10 flex items-center justify-between text-sm">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Amser
        </Link>
        <span className="flex gap-4 text-zinc-600">
          <Link href="/privacidade" className="hover:underline">Privacidade</Link>
          <Link href="/termos" className="hover:underline">Termos</Link>
        </span>
      </nav>
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-zinc-500">Última atualização: {updated}</p>
      <article className="mt-8 space-y-4 text-[15px] leading-relaxed text-zinc-700 [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-zinc-900 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </article>
      <footer className="mt-16 border-t border-zinc-200 pt-6 text-sm text-zinc-500">
        {l.name}
        {l.cnpj && <> · CNPJ {l.cnpj}</>} · <a href={`mailto:${l.email}`} className="underline">{l.email}</a>
      </footer>
    </main>
  );
}
