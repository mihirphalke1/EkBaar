"use client";
import { useApp } from "@/components/app-provider";
import { LANGS, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LABEL: Record<Lang, string> = { hi: "हिंदी", mr: "मराठी", en: "EN" };

export function LangToggle() {
  const { lang, setLang, t } = useApp();
  return (
    <div role="group" aria-label={t("lang.label")} className="flex rounded-xl bg-secondary p-1">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          data-testid={`lang-${l}`}
          onClick={() => setLang(l)}
          className={cn(
            "min-h-10 min-w-12 rounded-lg px-3 text-sm font-medium",
            lang === l ? "bg-card text-primary shadow-sm" : "text-muted-foreground",
          )}
        >
          {LABEL[l]}
        </button>
      ))}
    </div>
  );
}
