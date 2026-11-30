import { ExamList } from "./clinical";
import { News2Card } from "./monitor";
import { SepsisCard } from "./sepsis-panel";
import type { SepsisRisk } from "@/lib/ml/sepsis";
import { Panel, SectionLabel } from "./page-head";
import { PriorityBadge, StatusBadge } from "./severity";
import { SourceChip, type SegmentMap } from "./source-chip";
import { Waiting } from "./time-ago";
import type { News2Param } from "@/lib/news2";
import type { PatientRecord, PendingItem, RequestEvent, TransferRequest } from "@/lib/types";
import { ageFrom, fmtTime, pad2 } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Cabeçalho do pedido: chip + origem → destino, nome 36px, meta e status à direita. */
export function RequestHeader({ r, patient, origin }: { r: TransferRequest; patient: PatientRecord; origin?: string }) {
  const p = patient.patient;
  const main = patient.conditions.find((c) => c.category === "diagnostico-principal");
  const sentAt = r.sent_at;
  return (
    <div className="flex flex-wrap items-end gap-[22px]">
      <div className="flex min-w-[min(300px,100%)] flex-1 flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <PriorityBadge priority={r.priority} withLabel />
          <span className="text-muted-foreground">·</span>
          <span>
            {origin} → <span className="font-medium">{r.specialty} · {r.bed_type}</span>
          </span>
        </div>
        <h1 className="text-[36px] leading-[1.05] font-medium tracking-[-0.025em]">{p.name[0].text}</h1>
        <span className="text-muted-foreground">
          {ageFrom(p.birthDate)} anos · {p.gender === "female" ? "Feminino" : "Masculino"} · Leito {patient.bed_label}
          {main ? ` · ${main.code.text}` : ""}
        </span>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <StatusBadge status={r.status} size="lg" />
        <span className="font-mono text-xs text-muted-foreground">
          {r.status === "rascunho" ? "rascunho" : r.status === "enviado" && sentAt ? <Waiting from={sentAt} prefix="aguardando há " /> : sentAt ? `enviado ${fmtTime(sentAt)}` : ""}
        </span>
      </div>
    </div>
  );
}

/** Faixa de estado (aprovado / negado / aguardando solicitante). */
export function StateInfo({ kicker, title, sub, tone }: { kicker: string; title: string; sub?: string | null; tone: "accent" | "muted" | "waiting" }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-[18px] rounded-[10px] border px-5 py-[18px]",
        tone === "accent" ? "border-primary bg-primary-soft" : "border-line2 bg-card",
      )}
    >
      <span className={cn("font-mono text-[11px] tracking-[0.1em]", tone === "muted" ? "text-muted-foreground" : "text-primary")}>{kicker}</span>
      <div className="flex min-w-[240px] flex-1 flex-col">
        <span className="text-lg font-medium">{title}</span>
        {sub && <span className="text-muted-foreground">{sub}</span>}
      </div>
    </div>
  );
}

export function PendingList({ items }: { items: PendingItem[] }) {
  if (!items.length) return <p className="text-muted-foreground">Nenhuma pendência apontada.</p>;
  return (
    <>
      {items.map((p, i) => (
        <div key={i} className={cn("flex gap-3", p.resolved && "opacity-55")}>
          <span
            className={cn(
              "mt-1 size-3.5 shrink-0 rounded-[3px] border-[1.5px]",
              p.resolved ? "border-primary bg-primary" : "border-sev-medio bg-transparent",
            )}
          />
          <div className="flex flex-col gap-px">
            <span className={cn("font-medium", p.resolved && "line-through")}>{p.item}</span>
            <span className="text-[12.5px] text-muted-foreground">{p.why}</span>
          </div>
        </div>
      ))}
    </>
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

const EVENT_DOT: Partial<Record<RequestEvent["type"], string>> = {
  aprovado: "bg-primary",
  complemento_pedido: "bg-primary",
  negado: "bg-muted-foreground",
};

export function Timeline({ events, origin }: { events: RequestEvent[]; origin?: string }) {
  return (
    <div className="flex flex-col">
      {events.map((e, i) => (
        <div key={e.id} className="grid grid-cols-[56px_12px_minmax(0,1fr)] gap-3">
          <span className="pt-0.5 font-mono text-[11.5px] text-muted-foreground">{fmtTime(e.created_at)}</span>
          <div className="flex flex-col items-center">
            <span className={cn("mt-1.5 size-[9px] rounded-[2px]", EVENT_DOT[e.type] ?? "bg-line2")} />
            {i < events.length - 1 && <span className="w-px flex-1 bg-line" />}
          </div>
          <div className="flex flex-col gap-px pb-4">
            <span className="font-medium">{EVENT_LABEL[e.type]}</span>
            <span className="text-[12.5px] text-muted-foreground">{e.actor === "central" ? "Central de Regulação" : (origin ?? "Hospital solicitante")}</span>
            {e.message && <p className="mt-1.5 rounded-md border bg-panel2 px-3 py-2.5 text-[13.5px] leading-normal">{e.message}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Pedido completo, somente leitura (usado pela central e pelo solicitante após o envio). */
export function RequestBody({ r, segments, events, origin, sepsis }: { r: TransferRequest; segments: SegmentMap; events: RequestEvent[]; origin?: string; sepsis: SepsisRisk | null }) {
  const breakdown = r.news2_breakdown as { params: News2Param[] } | null;
  const open = r.pending_items.filter((p) => !p.resolved).length;
  return (
    <div className="grid items-start gap-5 min-[1080px]:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-3">
        <Panel className="gap-3">
          <span className="label-mono">Motivo da transferência</span>
          <p className="text-lg leading-[1.55] tracking-[-0.005em] text-pretty">
            {r.reason}{" "}
            {r.reason_source && (
              <SourceChip sourceId={r.reason_source.source_id} quote={r.reason_source.quote} segments={segments} className="ml-1" />
            )}
          </p>
          {r.priority_rationale && (
            <p className="border-t pt-3 text-[13.5px] text-muted-foreground">
              <span className="font-mono text-[11px] tracking-[0.08em] text-foreground">PRIORIDADE {r.priority} ·</span> {r.priority_rationale}
            </p>
          )}
        </Panel>

        <Panel className="gap-1">
          <SectionLabel className="mb-2" aside={<span className="hidden font-mono text-[11px] text-faint min-[720px]:inline">clique na fonte para ver o trecho original</span>}>
            Resumo clínico
          </SectionLabel>
          {r.summary_claims.map((c, i) => (
            <div key={i} className="flex items-start justify-between gap-4 border-t py-[11px]">
              <span className="text-[15px] leading-[1.55]">
                {c.text}
                {c.edited && <span className="ml-2 font-mono text-[10.5px] tracking-[0.08em] text-sev-medio">EDITADO PELO MÉDICO</span>}
              </span>
              <SourceChip sourceId={c.source_id} quote={c.quote} segments={segments} align="end" />
            </div>
          ))}
        </Panel>

        <Panel className="gap-2.5">
          <span className="label-mono">Exames relevantes</span>
          <ExamList exams={r.relevant_exams}>{(e) => <SourceChip sourceId={e.source_id} quote="" segments={segments} align="end" />}</ExamList>
        </Panel>
      </div>

      <aside className="flex flex-col gap-3">
        <News2Card
          title="NEWS2 NO PEDIDO"
          score={r.news2_score}
          band={r.news2_band}
          params={breakdown?.params ?? []}
          measuredAt={(r.vitals_snapshot as { measuredAt?: string }).measuredAt}
          suffix="calculado pelo sistema"
        />
        <SepsisCard risk={sepsis} />
        <div className="flex flex-col gap-3 rounded-[10px] border bg-card p-[18px]">
          <SectionLabel aside={open > 0 && <span className="font-mono text-[11px] tracking-[0.08em] text-sev-medio">{pad2(open)} EM ABERTO</span>}>
            Pendências
          </SectionLabel>
          <PendingList items={r.pending_items} />
        </div>
        {events.length > 0 && (
          <div className="flex flex-col gap-3.5 rounded-[10px] border bg-card p-[18px]">
            <span className="label-mono">Histórico</span>
            <Timeline events={events} origin={origin} />
          </div>
        )}
      </aside>
    </div>
  );
}
