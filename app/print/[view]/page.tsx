"use client";
import { useParams } from "next/navigation";
import { useApp } from "@/components/app-provider";
import { VIEWS, VIEW_COMPONENTS, type ViewId } from "@/components/print/views";

export default function PrintPage() {
  const { view } = useParams<{ view: string }>();
  const { ready, t } = useApp();
  if (!VIEWS.includes(view as ViewId)) return <p className="p-6" data-testid="print-unknown">{t("print.unknown")}</p>;
  if (!ready) return <p className="p-6 text-muted-foreground">{t("print.loading")}</p>;
  const View = VIEW_COMPONENTS[view as ViewId];
  return <View />;
}
