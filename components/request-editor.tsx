"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ExamList } from "./clinical";
import { News2Compact } from "./monitor";
import { SepsisCard } from "./sepsis-panel";
import type { SepsisRisk } from "@/lib/ml/sepsis";
import { Panel, SectionLabel } from "./page-head";
import { PriorityBadge, PRIORITY_LABEL } from "./severity";
import { SourceChip, type SegmentMap } from "./source-chip";
import { discardDraft, sendRequest } from "@/app/actions/pedidos";
import { BED_TYPES, SPECIALTIES, type Claim, type PendingItem, type Priority, type TransferRequest } from "@/lib/types";
import type { News2Param } from "@/lib/news2";
import { pad2 } from "@/lib/format";
import { cn } from "@/lib/utils";

const PRIORITIES: Priority[] = ["P1", "P2", "P3", "P4"];

export function RequestEditor({ r, segments, sepsis }: { r: TransferRequest; segments: SegmentMap; sepsis: SepsisRisk | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [reason, setReason] = useState(r.reason ?? "");
  const [specialty, setSpecialty] = useState(r.specialty ?? SPECIALTIES[0]);
  const [bedType, setBedType] = useState(r.bed_type ?? BED_TYPES[0]);
  const [priority, setPriority] = useState<Priority>(r.priority ?? "P3");
  const [claims, setClaims] = useState<Claim[]>(r.summary_claims);
  const [items, setItems] = useState<PendingItem[]>(r.pending_items);
  const rejected = (r.ai_raw as { rejected_count?: number } | null)?.rejected_count ?? 0;
  const breakdown = r.news2_breakdown as { params: News2Param[] } | null;
  const openItems = items.filter((i) => !i.resolved).length;

  const updateClaim = (i: number, text: string) =>
    setClaims((cs) => cs.map((c, j) => (j === i ? { ...c, text, edited: text !== r.summary_claims[i]?.text } : c)));

  function send() {
    start(async () => {
      const res = await sendRequest(r.id, { reason, specialty, bed_type: bedType, priority, summary_claims: claims, pending_items: items });
      if (res.ok) toast.success("Pedido enviado à central de regulação");
      else toast.error(res.error);
      router.refresh();
    });
  }

  function discard() {
    start(async () => {
      const res = await discardDraft(r.id);
      if (res.ok) router.push(`/solicitante/pacientes/${r.patient_id}`);
      else {
        toast.error(res.error);
        router.refresh();
      }
    });
  }

  return (
    <>
      <div className="flex items-center gap-3.5 rounded-lg border border-dashed border-line2 px-4 py-3 text-muted-foreground max-[719px]:flex-col max-[719px]:items-start max-[719px]:gap-1.5">
        <span className="font-mono text-[11px] tracking-[0.1em] whitespace-nowrap text-primary">GERADO PELA IA</span>
        <span>
          Rascunho montado a partir do prontuário. <span className="text-foreground">Revise, edite o que precisar e envie.</span>
          {rejected > 0 &&
            ` ${rejected} ${rejected > 1 ? "afirmações foram descartadas" : "afirmação foi descartada"} por não ter fonte confirmada no prontuário.`}
        </span>
      </div>

      <div className="grid items-start gap-5 min-[1080px]:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-3">
          <Panel className="gap-5">
            <div className="flex flex-col gap-2.5">
              <span className="label-mono">Motivo da transferência</span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="field resize-y px-3.5 py-3 text-[15px] leading-[1.6]"
                aria-label="Motivo da transferência"
              />
              {r.reason_source && (
                <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.06em] text-faint">
                  FONTE <SourceChip sourceId={r.reason_source.source_id} quote={r.reason_source.quote} segments={segments} />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 min-[720px]:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="label-mono">Especialidade</span>
                <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="field h-[42px] px-2.5 text-[14.5px]">
                  {SPECIALTIES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-2">
                <span className="label-mono">Tipo de leito</span>
                <select value={bedType} onChange={(e) => setBedType(e.target.value)} className="field h-[42px] px-2.5 text-[14.5px]">
                  {BED_TYPES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <span className="label-mono">
                Prioridade {r.priority && <span className="text-faint">· sugerida pela IA: {r.priority}</span>}
              </span>
              <div role="radiogroup" aria-label="Prioridade" className="grid grid-cols-2 gap-2 min-[720px]:grid-cols-4">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    role="radio"
                    aria-checked={priority === p}
                    onClick={() => setPriority(p)}
                    className={cn(
                      "flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-colors hover:border-line2",
                      priority === p ? "border-primary bg-primary-soft hover:border-primary" : "border-line bg-transparent",
                    )}
                  >
                    <PriorityBadge priority={p} className="py-0.5 px-[7px]" />
                    <span className="font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground">{PRIORITY_LABEL[p]}</span>
                  </button>
                ))}
              </div>
              {r.priority_rationale && <p className="text-[13px] text-muted-foreground">{r.priority_rationale}</p>}
            </div>
          </Panel>

          <Panel className="gap-2.5">
            <SectionLabel aside={<span className="font-mono text-[11px] text-faint">cada frase tem fonte</span>}>Resumo clínico</SectionLabel>
            {claims.map((c, i) => (
              <div key={i} className="group -mx-1.5 flex items-start gap-2 rounded-lg p-1.5 transition-colors hover:bg-panel2">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <textarea
                    value={c.text}
                    onChange={(e) => updateClaim(i, e.target.value)}
                    rows={1}
                    aria-label={`Afirmação ${i + 1}`}
                    className="w-full resize-none rounded-md border border-transparent bg-transparent px-2 py-[5px] text-[15px] leading-[1.55] text-foreground outline-none [field-sizing:content] focus-visible:border-primary focus-visible:bg-background"
                  />
                  <div className="flex items-center gap-2.5 px-2">
                    <SourceChip sourceId={c.source_id} quote={c.quote} segments={segments} />
                    {c.edited && <span className="font-mono text-[10.5px] tracking-[0.08em] text-sev-medio">EDITADO</span>}
                  </div>
                </div>
                <button
                  type="button"
                  title="Remover afirmação"
                  aria-label="Remover afirmação"
                  onClick={() => setClaims((cs) => cs.filter((_, j) => j !== i))}
                  className="mt-1 grid size-7 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-line hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </Panel>

          <Panel className="gap-2.5">
            <span className="label-mono">Exames relevantes</span>
            <ExamList exams={r.relevant_exams}>{(e) => <SourceChip sourceId={e.source_id} quote="" segments={segments} align="end" />}</ExamList>
          </Panel>
        </div>

        <aside className="flex flex-col gap-3 min-[1080px]:sticky min-[1080px]:top-[76px]">
          <div className="flex flex-col gap-3 rounded-[10px] border bg-card p-[18px]">
            <SectionLabel
              aside={openItems > 0 && <span className="font-mono text-[11px] tracking-[0.08em] text-sev-medio">{pad2(openItems)} EM ABERTO</span>}
            >
              Antes de enviar
            </SectionLabel>
            {items.length === 0 ? (
              <p className="text-muted-foreground">A IA não encontrou pendências.</p>
            ) : (
              <div className="-mx-2 flex flex-col">
                {items.map((it, i) => (
                  <button
                    key={i}
                    type="button"
                    role="checkbox"
                    aria-checked={it.resolved}
                    onClick={() => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, resolved: !x.resolved } : x)))}
                    className="flex items-start gap-3 rounded-lg px-2 py-[9px] text-left transition-colors hover:bg-panel2"
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-[4px] border-[1.5px] text-primary-foreground",
                        it.resolved ? "border-primary bg-primary" : "border-sev-medio bg-transparent",
                      )}
                    >
                      {it.resolved && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <span className={cn("flex flex-col gap-px", it.resolved && "opacity-55")}>
                      <span className={cn("font-medium", it.resolved && "line-through")}>{it.item}</span>
                      <span className="text-[12.5px] text-muted-foreground">{it.why}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-1.5 border-t pt-3.5">
              <button
                onClick={send}
                disabled={pending || !reason.trim()}
                className="flex h-[46px] items-center justify-center gap-2 rounded-lg bg-primary text-[15px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-45"
              >
                <Send className="size-4" /> Enviar para a central
              </button>
              {openItems > 0 && <p className="text-center text-[12.5px] text-muted-foreground">A central verá as pendências em aberto.</p>}
              <button
                onClick={discard}
                disabled={pending}
                className="flex h-[38px] items-center justify-center gap-2 rounded-lg text-[13.5px] text-muted-foreground transition-colors hover:bg-panel2 hover:text-foreground disabled:opacity-50"
              >
                <Trash2 className="size-3.5" /> Descartar rascunho
              </button>
            </div>
          </div>
          <News2Compact score={r.news2_score} band={r.news2_band} params={breakdown?.params ?? []} />
          <SepsisCard risk={sepsis} />
        </aside>
      </div>
    </>
  );
}
