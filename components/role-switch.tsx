"use client";
import Link from "next/link";
import { useApp } from "@/components/app-provider";

/** Placeholder switch: ASHA is this screen, ANM opens the ANM dashboard when it exists (Phase 5). */
export function RoleSwitch() {
  const { t } = useApp();
  return (
    <div role="group" aria-label={t("role.label")} className="flex rounded-xl bg-secondary p-1 text-sm font-medium">
      <span aria-current="true" className="flex min-h-10 min-w-14 items-center justify-center rounded-lg bg-card px-3 text-primary shadow-sm">
        {t("role.asha")}
      </span>
      <Link href="/anm" className="flex min-h-10 min-w-14 items-center justify-center rounded-lg px-3 text-muted-foreground">
        {t("role.anm")}
      </Link>
    </div>
  );
}
