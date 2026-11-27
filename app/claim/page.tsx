"use client";
import { useApp } from "@/components/app-provider";
import { MoneyMeter } from "@/components/money-meter";

/** Placeholder until Phase 5 builds the full Paisa screen; keeps the bottom nav link alive. */
export default function ClaimPage() {
  const { t } = useApp();
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold text-foreground" lang="hi">{t("nav.money")}</h2>
      <MoneyMeter />
    </div>
  );
}
