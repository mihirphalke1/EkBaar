"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, IndianRupee, Mic } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { SyncBadge } from "@/components/sync-badge";
import { LangToggle } from "@/components/lang-toggle";
import { RoleSwitch } from "@/components/role-switch";
import { ResetDemo } from "@/components/reset-demo";
import { Toaster } from "@/components/toast";
import { cn } from "@/lib/utils";

const ASHA_PATHS = ["/", "/registers", "/claim"];

const NAV = [
  { href: "/", key: "nav.today", Icon: Mic },
  { href: "/registers", key: "nav.registers", Icon: BookOpen },
  { href: "/claim", key: "nav.money", Icon: IndianRupee },
] as const;

/** ASHA shell: header, 480 px column, bottom nav. Other routes (ANM, print, about) render bare. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { t } = useApp();
  if (!ASHA_PATHS.includes(path)) return <>{children}</>;
  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-background sm:border-x sm:border-border">
      <header className="px-4 pt-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="flex items-baseline gap-2 text-2xl font-bold leading-none text-primary">
            EkBaar
            <span lang="hi" className="text-sm font-medium text-muted-foreground">एकबार</span>
          </h1>
          <SyncBadge />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <LangToggle />
          <RoleSwitch />
        </div>
      </header>
      <main className="flex-1 px-4 pb-32 pt-4">{children}</main>
      <footer className="px-4 pb-24 text-center text-sm text-muted-foreground">
        <ResetDemo />
        <p className="mt-2">{t("footer")}</p>
      </footer>
      <nav
        aria-label={t("nav.main")}
        className="fixed inset-x-0 bottom-0 z-30 mx-auto grid max-w-[480px] grid-cols-3 gap-1 border-t border-border bg-card px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
      >
        {NAV.map(({ href, key, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              data-testid={`nav-${href === "/" ? "today" : href.slice(1)}`}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-medium transition-colors",
                active ? "bg-primary-50 text-primary" : "text-muted-foreground",
              )}
              style={active ? { background: "var(--eb-primary-50)" } : undefined}
            >
              <Icon className="size-6" strokeWidth={2} aria-hidden />
              {t(key)}
            </Link>
          );
        })}
      </nav>
      <Toaster />
    </div>
  );
}
