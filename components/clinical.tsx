import { Card } from "@/components/ui/card";
import { SourceChip, type SegmentMap } from "./source-chip";
import { News2Badge, bandLabel } from "./severity";
import type { News2Param } from "@/lib/news2";
import type { Claim, News2Band, PatientRecord, RelevantExam } from "@/lib/types";
import { ageFrom, fmtDateTime, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-2">
      <h3 className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">{children}</h3>
      {aside}
    </div>
  );
}

export function PatientLine({ record, hospital }: { record: PatientRecord; hospital?: string }) {
  const p = record.patient;
  const main = record.conditions.find((c) => c.category === "diagnostico-principal");
  return (
    <div className="min-w-0">
      <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{p.name[0].text}</h1>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {ageFrom(p.birthDate)} anos · {p.gender === "male" ? "Masc." : "Fem."} · Leito {record.bed_label}
        {hospital ? ` · ${hospital}` : ""}
      </p>
      {main && <p className="mt-1 text-sm font-medium">{main.code.text}</p>}
    </div>
  );
}

export function ClaimList({ claims, segments }: { claims: Claim[]; segments: SegmentMap }) {
  return (
    <ul className="space-y-2">
      {claims.map((c, i) => (
        <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed">
          <span className="mt-2.5 size-1 shrink-0 rounded-full bg-muted-foreground/60" />
          <span>
            {c.text} <SourceChip sourceId={c.source_id} quote={c.quote} segments={segments} className="ml-0.5" />
            {c.edited && <span className="ml-1.5 text-[11px] text-muted-foreground italic">editado pelo médico</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function News2Panel({
  score,
  band,
  params,
  measuredAt,
  segments,
}: {
  score: number | null;
  band: News2Band | null;
  params: News2Param[];
  measuredAt?: string;
  segments: SegmentMap;
}) {
  if (score === null || !band) {
    return <p className="text-sm text-muted-foreground">Sinais vitais incompletos — NEWS2 não calculável.</p>;
  }
  const stale = measuredAt && Date.now() - new Date(measuredAt).getTime() > 6 * 3600_000;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-3xl font-semibold tabular-nums">{score}</span>
        <div className="flex flex-col">
          <News2Badge score={score} band={band} className="w-fit" />
          <span className="mt-0.5 text-xs text-muted-foreground">{bandLabel(band)} · calculado pelo sistema</span>
        </div>
      </div>
      {measuredAt && (
        <p className={cn("mt-2 text-xs", stale ? "font-medium text-foreground" : "text-muted-foreground")}>
          Sinais de {fmtDateTime(measuredAt)} ({timeAgo(measuredAt)}){stale ? " · desatualizados" : ""}
        </p>
      )}
      <ul className="mt-3 divide-y rounded-lg border">
        {params.map((p) => (
          <li key={p.key} className="flex items-center gap-2 px-3 py-1.5 text-sm">
            <span className="flex-1 text-muted-foreground">{p.label}</span>
            <span className="font-medium tabular-nums">{p.value}</span>
            {p.source_id && segments[p.source_id] && (
              <SourceChip sourceId={p.source_id} quote="" segments={segments} className="px-1 [&>span]:hidden" />
            )}
            <span
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums",
                p.points === 0 && "text-muted-foreground",
                p.points === 1 && "bg-sev-baixo-bg text-sev-baixo",
                p.points === 2 && "bg-sev-medio-bg text-sev-medio",
                p.points === 3 && "bg-sev-alto text-white",
              )}
              title={`${p.points} ponto(s)`}
            >
              {p.points}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ExamList({ exams, segments }: { exams: RelevantExam[]; segments: SegmentMap }) {
  if (!exams.length) return <p className="text-sm text-muted-foreground">Nenhum exame selecionado.</p>;
  return (
    <div className="divide-y rounded-lg border bg-card">
      {exams.map((e) => (
        <div key={e.source_id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
          <div className="min-w-0">
            <div className="font-medium">{e.name}</div>
            <div className="text-muted-foreground">{e.value}</div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-xs text-muted-foreground tabular-nums">{fmtDateTime(e.datetime)}</span>
            <SourceChip sourceId={e.source_id} quote="" segments={segments} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <Card className={cn("gap-0 p-4 shadow-none sm:p-5", className)}>{children}</Card>;
}
