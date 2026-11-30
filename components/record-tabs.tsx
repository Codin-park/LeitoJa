"use client";

import { useState } from "react";
import { observationText } from "@/lib/prontuario/segment";
import { fmtStamp } from "@/lib/format";
import type { News2Param } from "@/lib/news2";
import type { PatientRecord } from "@/lib/types";
import { Segmented, segmentCls } from "./page-head";
import { paramValue, pointText } from "./monitor";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "evolucao", label: "EVOLUÇÃO" },
  { key: "sinais", label: "SINAIS VITAIS" },
  { key: "exames", label: "EXAMES" },
  { key: "meds", label: "MEDICAÇÕES" },
  { key: "diag", label: "DIAGNÓSTICOS" },
] as const;

type Tab = (typeof TABS)[number]["key"];

const VITAL_KEY: Record<News2Param["key"], string> = {
  respRate: "FR",
  spo2: "SpO₂",
  onOxygen: "O₂",
  temperature: "TEMP",
  systolic: "PAS",
  heartRate: "FC",
  consciousness: "CONSC.",
};
const VITAL_ORDER: News2Param["key"][] = ["respRate", "spo2", "onOxygen", "temperature", "systolic", "heartRate", "consciousness"];

const panel = "rounded-[10px] border bg-card";
const listRow = "-mt-px flex justify-between gap-4 border-t px-5 py-3.5";

export function RecordTabs({ record, latest }: { record: PatientRecord; latest?: { params: News2Param[]; measuredAt: string } | null }) {
  const [tab, setTab] = useState<Tab>("evolucao");

  const vitalsByTime = new Map<string, typeof record.observations>();
  for (const o of record.observations.filter((o) => o.category === "vital-signs")) {
    vitalsByTime.set(o.effectiveDateTime, [...(vitalsByTime.get(o.effectiveDateTime) ?? []), o]);
  }
  const vitalGroups = [...vitalsByTime.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const older = latest ? vitalGroups.filter(([t]) => t !== latest.measuredAt) : vitalGroups;
  const exams = record.observations.filter((o) => o.category !== "vital-signs").sort((a, b) => b.effectiveDateTime.localeCompare(a.effectiveDateTime));
  const notes = [...record.notes].sort((a, b) => b.datetime.localeCompare(a.datetime));

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Segmented>
        {TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)} className={segmentCls(tab === t.key)} aria-pressed={tab === t.key}>
            {t.label}
          </button>
        ))}
      </Segmented>

      {tab === "evolucao" && (
        <div className="flex flex-col gap-2.5">
          {notes.map((n) => (
            <article key={n.id} className={cn(panel, "flex flex-col gap-2.5 px-5 py-[18px]")}>
              <header className="flex flex-wrap justify-between gap-3">
                <span className="font-medium">{n.author}</span>
                <span className="font-mono text-xs text-muted-foreground">{fmtStamp(n.datetime)}</span>
              </header>
              <p className="font-mono text-[13px] leading-[1.75] whitespace-pre-wrap text-foreground/90">{n.text}</p>
            </article>
          ))}
        </div>
      )}

      {tab === "sinais" && (
        <div className="flex flex-col gap-2.5">
          {latest && (
            <VitalsGroup
              title={`${fmtStamp(latest.measuredAt)} · ÚLTIMA AFERIÇÃO`}
              items={VITAL_ORDER.map((k) => latest.params.find((p) => p.key === k))
                .filter((p): p is News2Param => !!p)
                .map((p) => ({ k: VITAL_KEY[p.key], v: paramValue(p), cls: pointText(p.points) }))}
            />
          )}
          {older.map(([t, obs]) => (
            <VitalsGroup
              key={t}
              title={fmtStamp(t)}
              items={obs.map((o) => {
                const [k, ...v] = observationText(o).split(": ");
                return { k: k.toUpperCase(), v: v.join(": "), cls: "text-foreground" };
              })}
            />
          ))}
        </div>
      )}

      {tab === "exames" && (
        <div className={cn(panel, "overflow-hidden")}>
          {exams.map((o) => {
            const [k, ...v] = observationText(o).split(": ");
            return (
              <div key={o.id} className={listRow}>
                <div className="flex flex-col">
                  <span className="font-medium">{k}</span>
                  <span className="font-mono text-[13px] text-muted-foreground">{v.join(": ")}</span>
                </div>
                <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">{fmtStamp(o.effectiveDateTime)}</span>
              </div>
            );
          })}
        </div>
      )}

      {tab === "meds" && (
        <div className={cn(panel, "overflow-hidden")}>
          {record.medications.map((m) => (
            <div key={m.id} className={cn(listRow, "flex-wrap")}>
              <span className="font-medium">{m.medication.text}</span>
              <span className="font-mono text-[13px] text-muted-foreground">{m.dosage}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "diag" && (
        <div className={cn(panel, "overflow-hidden")}>
          {record.conditions.map((c) => (
            <div key={c.id} className={cn(listRow, "items-center")}>
              <span className="font-medium">{c.code.text}</span>
              <span
                className={cn(
                  "font-mono text-[10.5px] tracking-[0.1em] whitespace-nowrap",
                  c.category === "diagnostico-principal" ? "text-primary" : "text-muted-foreground",
                )}
              >
                {c.category === "diagnostico-principal" ? "PRINCIPAL" : c.category === "comorbidade" ? "COMORBIDADE" : "SECUNDÁRIO"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function VitalsGroup({ title, items }: { title: string; items: { k: string; v: string; cls: string }[] }) {
  return (
    <div className={cn(panel, "flex flex-col gap-3.5 px-5 py-[18px]")}>
      <span className="font-mono text-xs text-muted-foreground">{title}</span>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-x-[18px] gap-y-3.5 font-mono">
        {items.map((v) => (
          <div key={v.k} className="flex flex-col gap-0.5">
            <span className="text-[10.5px] tracking-[0.08em] text-faint">{v.k}</span>
            <span className={cn("text-xl", v.cls)}>{v.v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
