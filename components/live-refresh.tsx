"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { browserDb } from "@/lib/supabase/client";

/** Assina o Supabase Realtime e recarrega os dados do servidor quando algo muda. */
export function LiveRefresh({ tables, onChange }: { tables: string[]; onChange?: (payload: unknown) => void }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const key = tables.join(",");

  useEffect(() => {
    const supa = browserDb();
    const channel = supa.channel(`live-${key}-${Math.random().toString(36).slice(2)}`);
    for (const table of key.split(",")) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        onChange?.(payload);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => router.refresh(), 150);
      });
    }
    channel.subscribe();
    return () => {
      supa.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, router]);

  return null;
}
