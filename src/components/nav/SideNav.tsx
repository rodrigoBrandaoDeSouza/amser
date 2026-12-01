"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";
import { Spinner } from "../Button";

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Ativo só na rota exata (ex.: "/painel"), não nas filhas. */
  exact?: boolean;
  /** Nome curto para a barra inferior do celular. */
  short?: string;
}
export interface NavGroup {
  title?: string;
  items: NavItem[];
}

const isActive = (pathname: string, item: NavItem) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");

/** Indicador de navegação em andamento: barra no topo + spinner no item clicado. */
function PendingIndicator({ spinner = true }: { spinner?: boolean }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <>
      <span className="nav-progress" role="progressbar" aria-label="Carregando página" />
      {spinner && <Spinner className="ml-auto size-3.5 text-ink-faint" />}
    </>
  );
}

function NavLinks({ groups, pathname, onNavigate }: { groups: NavGroup[]; pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Menu principal" className="space-y-5">
      {groups.map((g, i) => (
        <div key={g.title ?? i}>
          {g.title && <div className="mb-1 px-3 text-xs font-semibold text-ink-faint">{g.title}</div>}
          <ul className="space-y-0.5">
            {g.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={
                      "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] transition-colors lg:min-h-0 lg:text-sm " +
                      (active ? "bg-plum-wash font-semibold text-plum" : "text-ink-soft hover:bg-paper hover:text-ink")
                    }
                  >
                    <Icon name={item.icon} className={"size-[18px] " + (active ? "text-plum" : "text-ink-faint group-hover:text-ink-soft")} />
                    <span className="truncate">{item.label}</span>
                    <PendingIndicator />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function TabLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={"flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold " + (active ? "text-plum" : "text-ink-soft")}
    >
      <Icon name={item.icon} className="size-[22px]" />
      {item.short ?? item.label}
      <PendingIndicator spinner={false} />
    </Link>
  );
}

/**
 * Menu do painel/admin. Computador: barra fixa à esquerda.
 * Celular: com `tabs`, barra inferior (atalhos + ação central + "Mais", que abre o menu completo);
 * sem `tabs`, barra no topo com o menu deslizante.
 */
export function SideNav({
  groups,
  brand,
  footer,
  tabs,
  action,
  title,
  children,
}: {
  groups: NavGroup[];
  /** Título da barra do topo no celular quando há `tabs` (ex.: nome do negócio). */
  title?: string;
  brand: ReactNode;
  footer: ReactNode;
  tabs?: NavItem[];
  /** Ação principal (ex.: novo agendamento): no centro da barra inferior e no topo do menu lateral. */
  action?: { mobile: ReactNode; desktop: ReactNode };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const current = groups.flatMap((g) => g.items).find((i) => isActive(pathname, i));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const half = tabs ? Math.ceil(tabs.length / 2) : 0;
  const inTabs = tabs?.some((t) => isActive(pathname, t)) ?? false;
  const moreGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !tabs?.some((t) => t.href === i.href)) }))
    .filter((g) => g.items.length);

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[16rem_1fr]">
      {/* Computador */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white lg:flex">
        <div className="border-b border-line px-4 py-4">{brand}</div>
        {action && <div className="px-3 pt-4">{action.desktop}</div>}
        <div className="flex-1 overflow-y-auto px-2 py-4">
          <NavLinks groups={groups} pathname={pathname} />
        </div>
        <div className="border-t border-line px-2 py-3">{footer}</div>
      </aside>

      {/* Celular: topo */}
      <div className="sticky top-0 z-30 flex min-h-12 items-center gap-3 border-b border-line bg-white/95 px-3 py-2 backdrop-blur lg:hidden">
        {!tabs && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="-m-1 rounded-lg p-2 text-ink hover:bg-paper"
            aria-label="Abrir menu"
            aria-expanded={open}
            aria-controls="menu-movel"
          >
            <Icon name="menu" className="size-5" />
          </button>
        )}
        <div className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{(tabs && title) || current?.label || "Menu"}</div>
      </div>

      {/* Celular: barra inferior */}
      {tabs && (
        <nav
          aria-label="Atalhos"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        >
          <div className="mx-auto flex max-w-lg items-stretch px-1">
            {tabs.slice(0, half).map((t) => <TabLink key={t.href} item={t} active={isActive(pathname, t)} />)}
            {action && <div className="flex flex-1 items-center justify-center">{action.mobile}</div>}
            {tabs.slice(half).map((t) => <TabLink key={t.href} item={t} active={isActive(pathname, t)} />)}
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="menu-movel"
              className={"flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold " + (!inTabs ? "text-plum" : "text-ink-soft")}
            >
              <Icon name="more" className="size-[22px]" />
              Mais
            </button>
          </div>
        </nav>
      )}

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu" id="menu-movel">
          <button type="button" className="fade-in absolute inset-0 bg-ink/45" aria-label="Fechar menu" onClick={() => setOpen(false)} />
          <div className={"fade-in absolute flex flex-col bg-white shadow-xl " + (tabs ? "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-[1.25rem]" : "inset-y-0 left-0 w-[85%] max-w-xs")}>
            <div className="flex items-start gap-2 border-b border-line px-4 py-4">
              <div className="min-w-0 flex-1">{brand}</div>
              <button type="button" onClick={() => setOpen(false)} className="-m-1 rounded-full p-2 text-ink-soft hover:bg-paper" aria-label="Fechar menu">
                <Icon name="close" className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {/* Com barra inferior, o menu mostra só o que não está nela. */}
              <NavLinks groups={tabs ? moreGroups : groups} pathname={pathname} onNavigate={() => setOpen(false)} />
              <div className="mt-4 border-t border-line pt-3">{footer}</div>
            </div>
          </div>
        </div>
      )}

      <div className={"min-w-0 " + (tabs ? "pb-tabbar" : "")}>{children}</div>
    </div>
  );
}

/** Item do rodapé do menu (Minha conta, Sair). */
export function FooterLink({ href, icon, children }: { href: string; icon: IconName; children: ReactNode }) {
  return (
    <Link href={href} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] text-ink-soft hover:bg-paper hover:text-ink lg:min-h-0 lg:text-sm">
      <Icon name={icon} className="size-[18px] text-ink-faint" />
      {children}
      <PendingIndicator />
    </Link>
  );
}
