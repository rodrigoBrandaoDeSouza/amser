import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenantUser, destroySession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { prisma } from "@/lib/db";
import { endSupportAction } from "./actions-completo";
import { SideNav, FooterLink, type NavGroup, type NavItem } from "@/components/nav/SideNav";
import { Icon } from "@/components/nav/icons";
import { Sheet } from "@/components/Sheet";
import { localDate } from "@/lib/time";
import { QuickBook } from "./QuickBook";

export const metadata = { robots: { index: false } };

async function logout() {
  "use server";
  await destroySession();
  redirect("/login");
}

const OWNER_NAV: NavGroup[] = [
  {
    items: [
      { href: "/painel", label: "Início", icon: "home", exact: true },
      { href: "/painel/agenda", label: "Agenda", icon: "calendar" },
      { href: "/painel/clientes", label: "Clientes", icon: "users" },
      { href: "/painel/lista-de-espera", label: "Lista de espera", icon: "clock" },
    ],
  },
  {
    title: "Seu negócio",
    items: [
      { href: "/painel/servicos", label: "Serviços e preços", icon: "scissors" },
      { href: "/painel/equipe", label: "Equipe", icon: "team" },
      { href: "/painel/unidades", label: "Unidades", icon: "store" },
      { href: "/painel/cupons", label: "Cupons", icon: "ticket" },
      { href: "/painel/relatorios", label: "Relatórios", icon: "chart" },
    ],
  },
  {
    title: "Página e WhatsApp",
    items: [
      { href: "/painel/marca", label: "Marca e página", icon: "palette" },
      { href: "/painel/mensagens", label: "Mensagens automáticas", icon: "message" },
      { href: "/painel/integracoes", label: "Integrações", icon: "plug" },
    ],
  },
  {
    title: "Conta",
    items: [
      { href: "/painel/configuracoes", label: "Configurações", icon: "settings" },
      { href: "/painel/plano", label: "Plano e faturas", icon: "card" },
    ],
  },
];

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const { user, tenant, support, db, professional } = await requireTenantUser({ allowStaff: true, allowBillingSuspended: true });
  const nav: NavGroup[] =
    user.role === "owner"
      ? OWNER_NAV
      : [
          {
            items: [
              { href: "/painel/agenda", label: can(user, "viewAllAgendas") ? "Agenda" : "Minha agenda", icon: "calendar" },
              ...(can(user, "viewCustomers") ? [{ href: "/painel/clientes", label: "Clientes", icon: "users" as const }] : []),
              ...(can(user, "viewReports") ? [{ href: "/painel/relatorios", label: "Relatórios", icon: "chart" as const }] : []),
            ],
          },
        ];
  const sub = user.role === "owner" ? await prisma.subscription.findFirst({ where: { tenantId: tenant.id }, orderBy: { periodEnd: "desc" } }) : null;

  // Celular: barra inferior com os atalhos do dia a dia; o resto fica em "Mais".
  const allItems = nav.flatMap((g) => g.items);
  const pick = (href: string, short: string): NavItem[] => {
    const it = allItems.find((i) => i.href === href);
    return it ? [{ ...it, short }] : [];
  };
  const tabs = [
    ...(user.role === "owner" ? pick("/painel", "Hoje") : []),
    ...pick("/painel/agenda", "Agenda"),
    ...pick("/painel/clientes", "Clientes"),
  ];

  // Botão "+" (novo agendamento / bloqueio), para quem pode mexer na agenda.
  let action: { mobile: React.ReactNode; desktop: React.ReactNode } | undefined;
  if (can(user, "manageBookings")) {
    const onlyPro = professional && !can(user, "viewAllAgendas") ? professional.id : undefined;
    const [services, pros] = await Promise.all([
      db.service.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, durationMinutes: true } }),
      db.professional.findMany({ where: { active: true, ...(onlyPro ? { id: onlyPro } : {}) }, orderBy: { displayName: "asc" }, select: { id: true, displayName: true } }),
    ]);
    const form = <QuickBook services={services} pros={pros} onlyPro={onlyPro} today={localDate(new Date(), tenant.timezone)} canBlockAll={!onlyPro} />;
    const title = "Novo agendamento";
    const subtitle = "Para quem ligou ou chegou no salão.";
    action = {
      mobile: (
        <Sheet
          title={title}
          subtitle={subtitle}
          triggerLabel={title}
          triggerClassName="flex size-12 items-center justify-center rounded-2xl bg-plum text-white shadow-[0_6px_16px_-6px_rgb(91_42_134/0.7)] active:scale-95"
          trigger={<Icon name="plus" className="size-6" />}
        >
          {form}
        </Sheet>
      ),
      desktop: (
        <Sheet
          title={title}
          subtitle={subtitle}
          triggerClassName="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-plum px-4 text-sm font-semibold text-white hover:bg-plum-deep"
          trigger={<><Icon name="plus" className="size-[18px]" /> {title}</>}
        >
          {form}
        </Sheet>
      ),
    };
  }

  const brand = (
    <div className="min-w-0">
      <Link href={user.role === "owner" ? "/painel" : "/painel/agenda"} className="block truncate text-[17px] font-bold tracking-tight text-ink">
        {tenant.name}
      </Link>
      {tenant.status === "active" ? (
        <a href={`/${tenant.slug}`} target="_blank" className="mt-1 inline-flex min-h-6 items-center gap-1.5 text-xs text-ink-soft hover:text-ink">
          <span className="size-1.5 rounded-full bg-mint" aria-hidden /> Página no ar, abrir
          <Icon name="external" className="size-3" />
        </a>
      ) : (
        <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-honey">
          <span className="size-1.5 rounded-full bg-honey" aria-hidden /> Página não publicada
        </span>
      )}
    </div>
  );
  const footer = (
    <div className="space-y-0.5">
      {!support && <FooterLink href="/conta" icon="user">Minha conta</FooterLink>}
      {support && (
        <form action={endSupportAction}>
          <button className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium text-violet-700 hover:bg-violet-50 lg:min-h-0 lg:text-sm">
            <Icon name="building" className="size-[18px]" /> Voltar ao admin
          </button>
        </form>
      )}
      <form action={logout}>
        <button className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-[15px] text-ink-soft hover:bg-paper hover:text-ink lg:min-h-0 lg:text-sm">
          <Icon name="logout" className="size-[18px] text-ink-faint" /> Sair
        </button>
      </form>
    </div>
  );
  return (
    <SideNav groups={nav} brand={brand} footer={footer} tabs={tabs} action={action} title={tenant.name}>
      {support && (
        <div className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-violet-700 px-4 py-2 text-sm text-white">
          <span>
            Gerenciando <strong>{tenant.name}</strong> como superadmin
            {tenant.status !== "active" && <> · página {tenant.status === "suspended" ? "suspensa" : "não publicada"}</>}
            <span className="hidden sm:inline"> · alterações ficam registradas com o seu usuário</span>
          </span>
          <form action={endSupportAction}>
            <button className="rounded-md bg-white/20 px-2.5 py-1 font-medium hover:bg-white/30">← Voltar ao admin</button>
          </form>
        </div>
      )}
      {tenant.status === "suspended" && (
        <div className="bg-red-700 px-4 py-2 text-center text-sm text-white">
          Sua página está suspensa por falta de pagamento. <Link href="/painel/plano" className="font-semibold underline">Regularizar agora</Link>
        </div>
      )}
      {sub?.status === "past_due" && tenant.status !== "suspended" && (
        <div className="bg-amber-500 px-4 py-2 text-center text-sm text-black">
          Fatura em aberto. Pague até {sub.graceUntil?.toLocaleDateString("pt-BR")} para evitar a suspensão.{" "}
          <Link href="/painel/plano" className="font-semibold underline">Ver fatura</Link>
        </div>
      )}
      {tenant.deletionScheduledAt && (
        <div className="bg-ink px-4 py-2 text-center text-sm text-white">
          Esta conta será excluída em {tenant.deletionScheduledAt.toLocaleDateString("pt-BR")}. Fale com o suporte para cancelar.
        </div>
      )}
      <main className="mx-auto max-w-6xl px-4 py-5 lg:px-8 lg:py-8">{children}</main>
    </SideNav>
  );
}
