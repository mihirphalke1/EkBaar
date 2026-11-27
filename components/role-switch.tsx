"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { cn } from "@/lib/utils";

export const ROLE_KEY = "ekbaar.role";

/**
 * ASHA | ANM switch. The choice is kept in localStorage and moves between "/" and "/anm".
 * Honest by design: there is no login, both roles read the same on-device demo data (see the "i" note).
 */
export function RoleSwitch() {
  const { t } = useApp();
  const path = usePathname();
  const router = useRouter();
  const [note, setNote] = useState(false);
  const role = path.startsWith("/anm") ? "anm" : "asha";

  const go = (next: "asha" | "anm") => {
    try { localStorage.setItem(ROLE_KEY, next); } catch { /* private mode: switch still works */ }
    if (next !== role) router.push(next === "anm" ? "/anm" : "/");
  };

  return (
    <div className="relative flex items-center gap-1">
      <div role="group" aria-label={t("role.label")} className="flex rounded-xl bg-secondary p-1 text-sm font-medium">
        {(["asha", "anm"] as const).map((r) => (
          <button
            key={r}
            type="button"
            data-testid={`role-${r}`}
            aria-pressed={role === r}
            onClick={() => go(r)}
            className={cn(
              "flex min-h-10 min-w-14 items-center justify-center rounded-lg px-3",
              role === r ? "bg-card text-primary shadow-sm" : "text-muted-foreground",
            )}
          >
            {t(r === "asha" ? "role.asha" : "role.anm")}
          </button>
        ))}
      </div>
      <button
        type="button"
        data-testid="role-info"
        aria-label={t("role.info")}
        aria-expanded={note}
        onClick={() => setNote((n) => !n)}
        className="flex size-10 items-center justify-center rounded-full text-muted-foreground"
      >
        <Info className="size-5" aria-hidden />
      </button>
      {note && (
        <p role="note" data-testid="role-note" className="absolute right-0 top-full z-40 mt-1 w-64 rounded-xl border border-border bg-card p-3 text-left text-sm shadow-md">
          {t("role.note")}
        </p>
      )}
    </div>
  );
}
