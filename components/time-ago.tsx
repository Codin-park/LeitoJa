"use client";
import { useEffect, useState } from "react";
import { durationShort, hhmm, minutesBetween, timeAgo } from "@/lib/format";

function useTick(ms = 30_000) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

export function TimeAgo({ iso, prefix = "" }: { iso: string; prefix?: string }) {
  useTick();
  return <span suppressHydrationWarning>{prefix}{timeAgo(iso)}</span>;
}

/** Tempo decorrido em HH:MM (estilo monitor); para de contar em `to`. */
export function Elapsed({ from, to }: { from: string; to?: string | null }) {
  useTick();
  return <span suppressHydrationWarning>{hhmm(minutesBetween(from, to))}</span>;
}

/** "42 min" · "1h 05" desde `from`. */
export function Waiting({ from, prefix = "" }: { from: string; prefix?: string }) {
  useTick();
  return <span suppressHydrationWarning>{prefix}{durationShort(minutesBetween(from))}</span>;
}
