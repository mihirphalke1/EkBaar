"use client";
import { useState } from "react";
import { Cloud, CloudOff } from "lucide-react";
import { useApp } from "@/components/app-provider";

export function SyncBadge() {
  const { online, pendingSync, t } = useApp();
  const [open, setOpen] = useState(false);
  const offline = !online;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        data-testid="sync-badge"
        className="flex min-h-12 items-center gap-2 rounded-full px-3 text-sm font-medium"
        style={offline ? { background: "var(--eb-warning-50)", color: "var(--eb-warning)" } : { background: "var(--eb-success-50)", color: "var(--eb-success)" }}
      >
        {offline ? <CloudOff className="size-5" aria-hidden /> : <Cloud className="size-5" aria-hidden />}
        {offline ? t("sync.offline", { n: pendingSync }) : t("sync.online")}
      </button>
      {open && (
        <div role="status" className="absolute right-0 top-14 z-40 w-64 rounded-2xl border border-border bg-card p-4 text-sm shadow-lg">
          <p className="font-medium">{pendingSync ? t("sync.pending", { n: pendingSync }) : t("sync.none")}</p>
          <p className="mt-1 text-muted-foreground">{t("sync.detail")}</p>
        </div>
      )}
    </div>
  );
}
