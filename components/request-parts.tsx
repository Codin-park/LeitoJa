import { CheckCircle2, Circle, CircleAlert } from "lucide-react";
import { ClaimList, ExamList, News2Panel, Panel, SectionTitle } from "./clinical";
import { SourceChip, type SegmentMap } from "./source-chip";
import { PriorityBadge, News2Badge } from "./severity";
import type { News2Param } from "@/lib/news2";
import type { PendingItem, RequestEvent, TransferRequest } from "@/lib/types";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SepsisPanel } from "./sepsis-panel";
import type { SepsisRisk } from "@/lib/ml/sepsis";

export function PendingList({ items }: { items: PendingItem[] }) {
  if (!items.length)
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <CheckCircle2 className="size-4" /> Nenhuma pendência apontada.
      </p>
    );
  return (
    <ul className="space-y-2">
      {items.map((p, i) => (
        <li key={i} className="flex gap-2.5 text-sm">
          {p.resolved ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
          <div className={cn(p.resolved && "text-muted-foreground line-through decoration-muted-foreground/50")}>
            <div className="font-medium">{p.item}</div>
            <div className="text-xs text-muted-foreground">{p.why}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

const EVENT_LABEL: Record<RequestEvent["type"], string> = {
  criado: "Rascunho gerado pela IA",
  enviado: "Pedido enviado à central",
  complemento_pedido: "Central pediu complemento",
  complemento_respondido: "Solicitante respondeu",
  aprovado: "Pedido aprovado",
  negado: "Pedido negado",
};

export function Timeline({ events }: { events: RequestEvent[] }) {
  return (
    <ol className="relative space-y-4 border-l pl-4">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-card bg-muted-foreground/60" />
          <div className="text-sm font-medium">{EVENT_LABEL[e.type]}</div>
          <div className="text-xs text-muted-foreground">
            {fmtDateTime(e.created_at)} · {e.actor === "central" ? "Central de Regulação" : "Hospital solicitante"}
          </div>
          {e.message && <p className="mt-1.5 rounded-lg bg-surface px-3 py-2 text-sm">{e.message}</p>}
        </li>
      ))}
    </ol>
  );
}

export function RequestHeadline({ r }: { r: TransferRequest }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <PriorityBadge priority={r.priority} />
      <News2Badge score={r.news2_score} band={r.news2_band} />
      <span className="text-sm text-muted-foreground">
        {r.specialty} · {r.bed_type}
      </span>
    </div>
  );
}

/** Pedido completo, somente leitura (usado pela central e pelo solicitante após o envio). */
export function RequestBody({ r, segments, events, sepsis }: { r: TransferRequest; segments: SegmentMap; events: RequestEvent[]; sepsis: SepsisRisk | null }) {
  const breakdown = r.news2_breakdown as { params: News2Param[] } | null;
  const open = r.pending_items.filter((p) => !p.resolved).length;
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-4">
        <Panel>
          <SectionTitle>Motivo da transferência</SectionTitle>
          <p className="text-[15px] leading-relaxed">
            {r.reason}{" "}
            {r.reason_source && <SourceChip sourceId={r.reason_source.source_id} quote={r.reason_source.quote} segments={segments} />}
          </p>
          {r.priority_rationale && (
            <p className="mt-3 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Prioridade {r.priority}:</span> {r.priority_rationale}
            </p>
          )}
        </Panel>
        <Panel>
          <SectionTitle aside={<span className="text-xs text-muted-foreground">clique na fonte para ver o trecho original</span>}>Resumo clínico</SectionTitle>
          <ClaimList claims={r.summary_claims} segments={segments} />
        </Panel>
        <Panel>
          <SectionTitle>Exames relevantes</SectionTitle>
          <ExamList exams={r.relevant_exams} segments={segments} />
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel>
          <SectionTitle>NEWS2 no pedido</SectionTitle>
          <News2Panel
            score={r.news2_score}
            band={r.news2_band}
            params={breakdown?.params ?? []}
            measuredAt={(r.vitals_snapshot as { measuredAt?: string }).measuredAt}
            segments={segments}
          />
        </Panel>
        <Panel>
          <SectionTitle>Risco de sepse</SectionTitle>
          <SepsisPanel risk={sepsis} />
        </Panel>
        <Panel>
          <SectionTitle aside={open > 0 && <span className="flex items-center gap-1 text-xs font-medium"><CircleAlert className="size-3.5" />{open} em aberto</span>}>
            Pendências
          </SectionTitle>
          <PendingList items={r.pending_items} />
        </Panel>
        {events.length > 0 && (
          <Panel>
            <SectionTitle>Histórico</SectionTitle>
            <Timeline events={events} />
          </Panel>
        )}
      </div>
    </div>
  );
}
