"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { observationText } from "@/lib/prontuario/segment";
import { fmtDateTime } from "@/lib/format";
import type { PatientRecord } from "@/lib/types";

export function RecordTabs({ record }: { record: PatientRecord }) {
  const vitalsByTime = new Map<string, typeof record.observations>();
  for (const o of record.observations.filter((o) => o.category === "vital-signs")) {
    vitalsByTime.set(o.effectiveDateTime, [...(vitalsByTime.get(o.effectiveDateTime) ?? []), o]);
  }
  const vitalGroups = [...vitalsByTime.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const exams = record.observations.filter((o) => o.category !== "vital-signs").sort((a, b) => b.effectiveDateTime.localeCompare(a.effectiveDateTime));
  const notes = [...record.notes].sort((a, b) => b.datetime.localeCompare(a.datetime));

  return (
    <Tabs defaultValue="evolucao">
      <TabsList className="w-full justify-start overflow-x-auto sm:w-fit">
        <TabsTrigger value="evolucao">Evolução</TabsTrigger>
        <TabsTrigger value="sinais">Sinais vitais</TabsTrigger>
        <TabsTrigger value="exames">Exames</TabsTrigger>
        <TabsTrigger value="meds">Medicações</TabsTrigger>
        <TabsTrigger value="diag">Diagnósticos</TabsTrigger>
      </TabsList>

      <TabsContent value="evolucao" className="mt-3 space-y-3">
        {notes.map((n) => (
          <article key={n.id} className="rounded-lg border bg-card p-3.5">
            <header className="mb-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{n.author}</span>
              <span>{fmtDateTime(n.datetime)}</span>
            </header>
            <p className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap">{n.text}</p>
          </article>
        ))}
      </TabsContent>

      <TabsContent value="sinais" className="mt-3 space-y-3">
        {vitalGroups.map(([t, obs]) => (
          <div key={t} className="rounded-lg border bg-card p-3.5">
            <div className="mb-2 text-xs text-muted-foreground">{fmtDateTime(t)}</div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
              {obs.map((o) => {
                const [k, ...v] = observationText(o).split(": ");
                return (
                  <div key={o.id}>
                    <div className="text-[11px] text-muted-foreground">{k}</div>
                    <div className="font-medium tabular-nums">{v.join(": ")}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </TabsContent>

      <TabsContent value="exames" className="mt-3">
        <div className="divide-y rounded-lg border bg-card">
          {exams.map((o) => {
            const [k, ...v] = observationText(o).split(": ");
            return (
              <div key={o.id} className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-sm">
                <div>
                  <div className="font-medium">{k}</div>
                  <div className="text-muted-foreground">{v.join(": ")}</div>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{fmtDateTime(o.effectiveDateTime)}</span>
              </div>
            );
          })}
        </div>
      </TabsContent>

      <TabsContent value="meds" className="mt-3">
        <div className="divide-y rounded-lg border bg-card">
          {record.medications.map((m) => (
            <div key={m.id} className="px-3.5 py-2.5 text-sm">
              <div className="font-medium">{m.medication.text}</div>
              <div className="text-muted-foreground">{m.dosage}</div>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="diag" className="mt-3">
        <div className="divide-y rounded-lg border bg-card">
          {record.conditions.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
              <span className="font-medium">{c.code.text}</span>
              <span className="text-xs text-muted-foreground">{c.category === "diagnostico-principal" ? "Principal" : "Comorbidade"}</span>
            </div>
          ))}
        </div>
      </TabsContent>
    </Tabs>
  );
}
