"use client";
import { useEffect, useState } from "react";
import { timeAgo } from "@/lib/format";

export function TimeAgo({ iso, prefix = "" }: { iso: string; prefix?: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  return <span suppressHydrationWarning>{prefix}{timeAgo(iso)}</span>;
}
