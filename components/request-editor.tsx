"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Send, Trash2, X, CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { ExamList, News2Panel, Panel, SectionTitle } from "./clinical";
import { SourceChip, type SegmentMap } from "./source-chip";
import { discardDraft, sendRequest } from "@/app/actions/pedidos";
import { BED_TYPES, SPECIALTIES, type Claim, type PendingItem, type Priority, type TransferRequest } from "@/lib/types";
import type { News2Param } from "@/lib/news2";
import { cn } from "@/lib/utils";
import { SepsisPanel } from "./sepsis-panel";
import type { SepsisRisk } from "@/lib/ml/sepsis";

const PRIORITIES: { v: Priority; label: string; hint: string }[] = [
  { v: "P1", label: "P1", hint: "Emergência" },
  { v: "P2", label: "P2", hint: "Urgente" },
  { v: "P3", label: "P3", hint: "Prioritário" },
  { v: "P4", label: "P4", hint: "Eletivo" },
];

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
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-4">
        <div className="rounded-xl border border-dashed bg-surface px-4 py-3 text-sm text-muted-foreground">
          Rascunho montado pela IA a partir do prontuário. <span className="text-foreground">Revise, edite o que precisar e envie.</span>
          {rejected > 0 && ` ${rejected} afirmação(ões) foram descartadas por não terem fonte confirmada no prontuário.`}
        </div>

        <Panel>
          <SectionTitle>Motivo da transferência</SectionTitle>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className="bg-card text-[15px]" />
          {r.reason_source && (
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              Fonte: <SourceChip sourceId={r.reason_source.source_id} quote={r.reason_source.quote} segments={segments} />
            </div>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">Especialidade</span>
              <NativeSelect value={specialty} onChange={(e) => setSpecialty(e.target.value)}>
                {SPECIALTIES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </NativeSelect>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-muted-foreground">Tipo de leito</span>
              <NativeSelect value={bedType} onChange={(e) => setBedType(e.target.value)}>
                {BED_TYPES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </NativeSelect>
            </label>
          </div>
          <div className="mt-4 space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Prioridade {r.priority && `(sugerida pela IA: ${r.priority})`}</span>
            <div role="radiogroup" className="grid grid-cols-4 gap-1.5">
              {PRIORITIES.map((p) => (
                <button
                  key={p.v}
                  type="button"
                  role="radio"
                  aria-checked={priority === p.v}
                  onClick={() => setPriority(p.v)}
                  className={cn(
                    "rounded-lg border bg-card px-2 py-2 text-left transition-colors hover:border-foreground/30",
                    priority === p.v && "border-foreground bg-foreground text-background hover:border-foreground",
                  )}
                >
                  <div className="text-sm font-semibold">{p.label}</div>
                  <div className={cn("text-[11px]", priority === p.v ? "text-background/70" : "text-muted-foreground")}>{p.hint}</div>
                </button>
              ))}
            </div>
            {r.priority_rationale && <p className="text-xs text-muted-foreground">{r.priority_rationale}</p>}
          </div>
        </Panel>

        <Panel>
          <SectionTitle aside={<span className="text-xs text-muted-foreground">cada frase tem fonte</span>}>Resumo clínico</SectionTitle>
          <ul className="space-y-2">
            {claims.map((c, i) => (
              <li key={i} className="group flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <Textarea
                    value={c.text}
                    onChange={(e) => updateClaim(i, e.target.value)}
                    rows={1}
                    className="min-h-0 resize-none border-transparent bg-transparent px-2 py-1.5 text-[15px] shadow-none hover:border-input focus-visible:border-ring focus-visible:bg-card [field-sizing:content]"
                  />
                  <div className="flex items-center gap-2 px-2">
                    <SourceChip sourceId={c.source_id} quote={c.quote} segments={segments} />
                    {c.edited && <span className="text-[11px] text-muted-foreground italic">editado</span>}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remover afirmação"
                  className="mt-1 opacity-60 group-hover:opacity-100"
                  onClick={() => setClaims((cs) => cs.filter((_, j) => j !== i))}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <SectionTitle>Exames relevantes</SectionTitle>
          <ExamList exams={r.relevant_exams} segments={segments} />
        </Panel>
      </div>

      <div className="space-y-4">
        <Panel className="lg:sticky lg:top-20">
          <SectionTitle aside={openItems > 0 && <span className="flex items-center gap-1 text-xs font-medium"><CircleAlert className="size-3.5" />{openItems} em aberto</span>}>
            Antes de enviar
          </SectionTitle>
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">A IA não encontrou pendências.</p>
          ) : (
            <ul className="space-y-1">
              {items.map((it, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer gap-2.5 rounded-lg p-1.5 text-sm hover:bg-surface">
                    <input
                      type="checkbox"
                      checked={it.resolved}
                      onChange={(e) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, resolved: e.target.checked } : x)))}
                      className="mt-0.5 size-4 shrink-0 accent-foreground"
                    />
                    <span className={cn(it.resolved && "text-muted-foreground line-through")}>
                      <span className="font-medium">{it.item}</span>
                      <span className="block text-xs text-muted-foreground">{it.why}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 space-y-2 border-t pt-4">
            <Button size="lg" className="h-11 w-full text-[15px]" onClick={send} disabled={pending || !reason.trim()}>
              <Send /> Enviar para a central
            </Button>
            {openItems > 0 && <p className="text-center text-xs text-muted-foreground">A central verá as {openItems} pendência(s) em aberto.</p>}
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={discard} disabled={pending}>
              <Trash2 /> Descartar rascunho
            </Button>
          </div>
        </Panel>

        <Panel>
          <SectionTitle>NEWS2</SectionTitle>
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
      </div>
    </div>
  );
}
