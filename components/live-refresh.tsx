"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { browserDb } from "@/lib/supabase/client";
import { liveStatus, useLiveStatus } from "@/lib/live-status";

/** Assina o Supabase Realtime e recarrega os dados do servidor quando algo muda. */
export function LiveRefresh({ tables, onChange }: { tables: string[]; onChange?: (payload: unknown) => void }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { attempt } = useLiveStatus();
  const key = tables.join(",");

  useEffect(() => {
    const supa = browserDb();
    let alive = true;
    const channel = supa.channel(`live-${key}-${Math.random().toString(36).slice(2)}`);
    for (const table of key.split(",")) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        onChange?.(payload);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => router.refresh(), 150);
      });
    }
    channel.subscribe((status) => {
      if (!alive) return;
      if (status === "SUBSCRIBED") {
        const wasOffline = !liveStatus.get().online;
        liveStatus.connected();
        if (wasOffline) {
          toast.success("Conexão restabelecida");
          router.refresh();
        }
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        liveStatus.lost();
      }
    });

    const offline = () => liveStatus.lost();
    const online = () => liveStatus.retry();
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      alive = false;
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      supa.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, router, attempt]);

  return null;
}
