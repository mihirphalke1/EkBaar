"use client";
import { useEffect, useState } from "react";
import { Mic, Volume2, IndianRupee } from "lucide-react";
import { useApp } from "@/components/app-provider";

/** First-run 3-step card. Dismissed once, remembered in localStorage. */
export function CoachCard() {
  const { t } = useApp();
  const [show, setShow] = useState(false);
  // Reads localStorage, which only exists in the browser: must run after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setShow(localStorage.getItem("ekbaar.coach") !== "done"); }, []);
  if (!show) return null;
  const steps = [
    { Icon: Mic, text: t("coach.1") },
    { Icon: Volume2, text: t("coach.2") },
    { Icon: IndianRupee, text: t("coach.3") },
  ];
  return (
    <section className="rounded-2xl border border-border p-4" style={{ background: "var(--eb-primary-50)" }} data-testid="coach-card" aria-labelledby="coach-title">
      <h2 id="coach-title" className="text-xl font-bold text-primary">{t("coach.title")}</h2>
      <ol className="mt-2 flex flex-col gap-2">
        {steps.map(({ Icon, text }, i) => (
          <li key={i} className="flex items-center gap-3 text-lg font-medium text-foreground">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-primary"><Icon className="size-5" aria-hidden /></span>
            <span><b>{i + 1}.</b> {text}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-base text-foreground">{t("coach.note")}</p>
      <button
        type="button"
        data-testid="coach-ok"
        onClick={() => { localStorage.setItem("ekbaar.coach", "done"); setShow(false); }}
        className="mt-3 min-h-14 w-full rounded-xl bg-primary px-4 text-lg font-bold text-primary-foreground"
      >
        {t("coach.ok")}
      </button>
    </section>
  );
}
