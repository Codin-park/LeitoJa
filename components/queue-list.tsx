"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock, CircleAlert } from "lucide-react";
import { News2Badge, PriorityBadge, StatusBadge } from "./severity";
import { TimeAgo } from "./time-ago";
import { cn } from "@/lib/utils";
import type { SepsisBand } from "@/lib/ml/sepsis";
import type { Priority, News2Band, RequestStatus, Claim } from "@/lib/types";

export type QueueItem = {
  id: string;
  status: RequestStatus;
  priority: Priority | null;
  news2_score: number | null;
  news2_band: News2Band | null;
  sent_at: string | null;
  decided_at: string | null;
  specialty: string | null;
  bed_type: string | null;
  short_summary: Claim[];
  open_pending: number;
  patient_name: string;
  patient_age: number;
  origin: string;
  sepsis_band: SepsisBand | null;
};

const EDGE: Record<string, string> = {
  P1: "before:bg-sev-alto",
  P2: "before:bg-sev-medio",
  P3: "before:bg-sev-baixo",
  P4: "before:bg-border",
};

export function QueueList({ items, empty }: { items: QueueItem[]; empty: string }) {
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    const ids = new Set(items.map((i) => i.id));
    if (seen.current) {
      const n = new Set([...ids].filter((id) => !seen.current!.has(id)));
      if (n.size) setFresh(n);
    }
    seen.current = ids;
  }, [items]);

  if (!items.length) return <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">{empty}</div>;

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {items.map((it) => (
        <li key={it.id} className={cn(fresh.has(it.id) && "animate-arrive")}>
          <Link
            href={`/central/pedidos/${it.id}`}
            className={cn(
              "relative flex h-full flex-col overflow-hidden rounded-xl border bg-card p-4 pl-5 transition-all hover:border-foreground/25 hover:shadow-sm",
              "before:absolute before:inset-y-0 before:left-0 before:w-1",
              EDGE[it.priority ?? "P4"],
              fresh.has(it.id) && "ring-2 ring-foreground/15",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={it.priority} />
              <News2Badge score={it.news2_score} band={it.news2_band} />
              {it.sepsis_band && it.sepsis_band !== "baixo" && (
                <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium text-muted-foreground" title="Risco de sepse (experimental)">
                  Sepse {it.sepsis_band}
                </span>
              )}
              {it.status !== "enviado" && <StatusBadge status={it.status} />}
              {it.sent_at && it.status === "enviado" && (
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                  <Clock className="size-3.5" />
                  <TimeAgo iso={it.sent_at} prefix="aguardando " />
                </span>
              )}
            </div>
            <div className="mt-3">
              <div className="font-semibold">
                {it.patient_name} <span className="font-normal text-muted-foreground">· {it.patient_age} anos</span>
              </div>
              <div className="text-sm text-muted-foreground">
                {it.origin} → <span className="text-foreground">{it.specialty}</span> · {it.bed_type}
              </div>
            </div>
            <ul className="mt-3 space-y-1 border-t pt-3 text-sm leading-snug">
              {it.short_summary.slice(0, 5).map((l, i) => (
                <li key={i} className="line-clamp-1">
                  {l.text}
                </li>
              ))}
            </ul>
            {it.open_pending > 0 && (
              <div className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <CircleAlert className="size-3.5" /> {it.open_pending} pendência(s) em aberto
              </div>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
