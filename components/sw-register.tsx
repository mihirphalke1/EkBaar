"use client";
import { useEffect } from "react";
import { initInstall } from "@/lib/install";

export function SwRegister() {
  useEffect(() => {
    initInstall();
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
