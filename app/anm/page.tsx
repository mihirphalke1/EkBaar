"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// ANM code is loaded only on /anm so ASHA screens stay light.
const AnmDashboard = dynamic(() => import("@/components/anm/dashboard"), {
  ssr: false,
  loading: () => <div className="mx-auto max-w-[1200px] space-y-3 p-6"><Skeleton className="h-12 w-full" /><Skeleton className="h-64 w-full" /></div>,
});

export default function AnmPage() {
  return <AnmDashboard />;
}
