"use client";
import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { canPrompt, initInstall, isIosSafari, isStandalone, promptInstall, subscribeInstall, wasInstalled } from "@/lib/install";

const KEY = "ekbaar.install";

/** Small dismissible card: "put the app on your phone". Chrome gets a real Install button; iOS Safari gets a one-line hint. */
export function InstallCard() {
  const { t } = useApp();
  const [mode, setMode] = useState<"none" | "prompt" | "ios">("none");

  useEffect(() => {
    initInstall();
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "dismissed"; } catch { /* private mode */ }
    const refresh = () => {
      if (dismissed || isStandalone() || wasInstalled()) setMode("none");
      else if (canPrompt()) setMode("prompt");
      else if (isIosSafari()) setMode("ios");
      else setMode("none");
    };
    refresh();
    return subscribeInstall(refresh);
  }, []);

  if (mode === "none") return null;
  const dismiss = () => {
    try { localStorage.setItem(KEY, "dismissed"); } catch { /* ignore */ }
    setMode("none");
  };
  return (
    <section className="eb-rise flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm" data-testid="install-card" aria-labelledby="install-title">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl" style={{ background: "var(--eb-primary-50)", color: "var(--eb-primary)" }}>
        {mode === "ios" ? <Share className="size-6" aria-hidden /> : <Download className="size-6" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="install-title" className="text-lg font-bold text-foreground">{t("install.title")}</h2>
        <p className="text-base text-muted-foreground" data-testid="install-body">{mode === "ios" ? t("install.ios") : t("install.body")}</p>
        <div className="mt-2 flex gap-2">
          {mode === "prompt" && (
            <button type="button" data-testid="install-btn" onClick={() => void promptInstall().then((o) => { if (o === "accepted") setMode("none"); })} className="eb-press flex min-h-12 items-center gap-2 rounded-xl bg-primary px-4 text-base font-bold text-primary-foreground">
              <Download className="size-5" aria-hidden />
              {t("install.btn")}
            </button>
          )}
          <button type="button" data-testid="install-later" onClick={dismiss} className="eb-press min-h-12 rounded-xl px-3 text-base font-medium text-muted-foreground underline">
            {t("install.later")}
          </button>
        </div>
      </div>
    </section>
  );
}
