"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { AncRegister, HbncRegister, HbycRegister, PrintLink, TbRegister, TeekaRegister, type Tab } from "@/components/register-views";

const TABS: { id: Tab; key: "reg.anc" | "reg.hbnc" | "reg.hbyc" | "reg.teeka" | "reg.tb" }[] = [
  { id: "anc", key: "reg.anc" },
  { id: "hbnc", key: "reg.hbnc" },
  { id: "hbyc", key: "reg.hbyc" },
  { id: "teeka", key: "reg.teeka" },
  { id: "tb", key: "reg.tb" },
];

export default function RegistersPage() {
  const { t, ready } = useApp();
  const [tab, setTab] = useState<Tab>("anc");
  const [q, setQ] = useState("");
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold text-foreground" lang="hi">{t("reg.title")}</h2>
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList className="grid h-auto w-full grid-cols-5 gap-1 bg-secondary p-1 group-data-horizontal/tabs:h-auto">
          {TABS.map((x) => (
            <TabsTrigger key={x.id} value={x.id} data-testid={`tab-${x.id}`} className="min-h-12 px-1 text-base font-medium data-active:text-primary">
              {t(x.key)}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="mt-3 flex items-center gap-2">
          <label className="relative flex-1">
            <span className="sr-only">{t("reg.search")}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              data-testid="reg-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("reg.search")}
              className="min-h-12 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-lg"
            />
          </label>
          <PrintLink tab={tab} />
        </div>
        <div className="mt-3">
          {!ready ? (
            <div className="flex flex-col gap-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
          ) : (
            <>
              <TabsContent value="anc"><AncRegister q={q} /></TabsContent>
              <TabsContent value="hbnc"><HbncRegister q={q} /></TabsContent>
              <TabsContent value="hbyc"><HbycRegister q={q} /></TabsContent>
              <TabsContent value="teeka"><TeekaRegister q={q} /></TabsContent>
              <TabsContent value="tb"><TbRegister q={q} /></TabsContent>
            </>
          )}
        </div>
      </Tabs>
    </div>
  );
}
