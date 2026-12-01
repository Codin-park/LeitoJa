import Link from "next/link";
import { PriorityBadge, PRIORITY_LABEL, STATUS_LABEL } from "./severity";
import { News2Bars, News2Readout, VitalsRow, cardBorder } from "./monitor";
import { Elapsed } from "./time-ago";
import { SepsisTag } from "./sepsis-panel";
import type { SepsisBand } from "@/lib/ml/sepsis";
import { cn } from "@/lib/utils";
import type { News2Param } from "@/lib/news2";
import type { Priority, News2Band, RequestStatus } from "@/lib/types";

export type QueueItem = {
  id: string;
  status: RequestStatus;
  priority: Priority | null;
  news2_score: number | null;
  news2_band: News2Band | null;
  params: News2Param[];
  sent_at: string | null;
  decided_at: string | null;
  specialty: string | null;
  bed_type: string | null;
  line: string;
  open_pending: number;
  patient_name: string;
  patient_age: number;
  patient_sex: "M" | "F";
  origin: string;
  sepsis_band: SepsisBand | null;
};

export function QueueList({ items, empty }: { items: QueueItem[]; empty: { title: string; sub: string } }) {
  if (!items.length) return <QueueEmpty {...empty} />;

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3 min-[720px]:grid-cols-[repeat(auto-fill,minmax(360px,1fr))]">
      {items.map((it) => {
        const waiting = it.status === "enviado";
        return (
          <li key={it.id} className="animate-lj-in">
            <Link
              href={`/central/pedidos/${it.id}`}
              className={cn(
                "flex h-full flex-col gap-4 rounded-[10px] border bg-card p-[18px] text-foreground transition-colors hover:border-line2 hover:bg-panel2",
                cardBorder(it.news2_band),
              )}
            >
              <div className="flex w-full items-center gap-2.5">
                <PriorityBadge priority={it.priority} />
                <span
                  className={cn(
                    "font-mono text-[11px] tracking-[0.1em] uppercase",
                    waiting || it.status === "negado" ? "text-muted-foreground" : "text-primary",
                  )}
                >
                  {waiting ? (it.priority ? PRIORITY_LABEL[it.priority] : "") : STATUS_LABEL[it.status]}
                </span>
                <SepsisTag band={it.sepsis_band} />
                {it.sent_at && (
                  <span className={cn("ml-auto font-mono text-[13px]", waiting ? "text-foreground" : "text-muted-foreground")} title="Tempo de espera">
                    <Elapsed from={it.sent_at} to={it.decided_at} />
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-[3px]">
                <span className="text-[19px] font-medium tracking-[-0.01em]">{it.patient_name}</span>
                <span className="text-[13px] text-muted-foreground">
                  {it.patient_age}a · {it.patient_sex} · {it.origin}
                </span>
                <span className="text-[13px]">
                  → {it.specialty} · {it.bed_type}
                </span>
              </div>

              <div className="flex w-full items-end justify-between">
                <News2Readout score={it.news2_score} band={it.news2_band} size={64} />
                {it.params.length > 0 && <News2Bars params={it.params} size="md" legend />}
              </div>

              {it.params.length > 0 && <VitalsRow params={it.params} />}

              <span className="text-[13px] leading-[1.45] text-muted-foreground">
                {it.line}{" "}
                {it.open_pending > 0 && (
                  <span className="text-primary">
                    {it.open_pending} {it.open_pending > 1 ? "pendências" : "pendência"}
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Fila vazia: "flatline" com ponto pulsante. */
export function QueueEmpty({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-[10px] border border-dashed border-line2 px-6 py-16 text-center">
      <div className="flex w-[min(420px,100%)] items-center" aria-hidden>
        <span className="h-px flex-1 bg-line2" />
        <span className="size-2 animate-lj-pulse rounded-full bg-primary" />
        <span className="h-px flex-1 bg-line2" />
      </div>
      <span className="font-mono text-[56px] leading-none font-medium text-line2">00</span>
      <span className="font-mono text-xs tracking-[0.1em]">{title}</span>
      <span className="text-[13.5px] text-muted-foreground">{sub}</span>
    </div>
  );
}
