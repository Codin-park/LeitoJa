import type { PatientRecord, RelevantExam } from "@/lib/types";
import { ageFrom, fmtStamp, timeAgo } from "@/lib/format";

/** Caixa LEITO 84×84 + nome 32px + meta + diagnóstico principal. */
export function PatientHeader({ record, hospital, aside }: { record: PatientRecord; hospital?: string; aside?: React.ReactNode }) {
  const p = record.patient;
  const main = record.conditions.find((c) => c.category === "diagnostico-principal");
  return (
    <div className="flex flex-wrap items-end gap-[22px]">
      <div className="flex size-[84px] shrink-0 flex-col items-center justify-center rounded-[10px] border bg-card">
        <span className="font-mono text-[10px] tracking-[0.1em] text-faint">LEITO</span>
        <span className="font-mono text-[26px] leading-[1.1] font-medium">{record.bed_label}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="text-[32px] leading-[1.1] font-medium tracking-[-0.025em]">{p.name[0].text}</h1>
        <span className="text-muted-foreground">
          {ageFrom(p.birthDate)} anos · {p.gender === "female" ? "Feminino" : "Masculino"}
          {hospital ? ` · ${hospital}` : ""} · internado {timeAgo(record.admitted_at)}
        </span>
        {main && <span className="font-medium">{main.code.text}</span>}
      </div>
      {aside}
    </div>
  );
}

/** Lista de exames (nome, valor mono, data mono à direita). */
export function ExamList({ exams, children }: { exams: RelevantExam[]; children?: (e: RelevantExam) => React.ReactNode }) {
  if (!exams.length) return <p className="text-muted-foreground">Nenhum exame selecionado.</p>;
  return (
    <div className="border-t">
      {exams.map((e) => (
        <div key={e.source_id} className="flex justify-between gap-4 border-b py-3">
          <div className="flex min-w-0 flex-col">
            <span className="font-medium">{e.name}</span>
            <span className="font-mono text-[13px] text-muted-foreground">{e.value}</span>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">{fmtStamp(e.datetime)}</span>
            {children?.(e)}
          </div>
        </div>
      ))}
    </div>
  );
}
