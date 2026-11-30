"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageHead } from "./page-head";
import { StatusBadge } from "./severity";
import { News2Bars, Vitals4, scoreText } from "./monitor";
import { pad2 } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { News2Param } from "@/lib/news2";
import type { News2Band, RequestStatus } from "@/lib/types";

export type PatientRow = {
  id: string;
  bed: string;
  name: string;
  meta: string;
  dx: string;
  admitted: string;
  score: number | null;
  band: News2Band | null;
  params: News2Param[];
  req: { id: string; status: RequestStatus } | null;
};

const COLS = "grid-cols-[56px_minmax(150px,1.3fr)_minmax(140px,1.4fr)_116px_150px_156px]";

export function PatientsView({ rows, hospital, initialQuery }: { rows: PatientRow[]; hospital: string; initialQuery: string }) {
  const [q, setQ] = useState(initialQuery);
  const term = useDeferredValue(q).trim().toLowerCase();
  const shown = term ? rows.filter((r) => `${r.name} ${r.dx} ${r.bed}`.toLowerCase().includes(term)) : rows;
  const compl = rows.filter((r) => r.req?.status === "complemento_solicitado");

  return (
    <div className="flex flex-col gap-5">
      <PageHead
        title="Pacientes internados"
        sub={`${hospital.toLowerCase()} · escolha um paciente para ver o prontuário e solicitar vaga`}
        aside={
          <label className="relative block w-[min(380px,calc(100vw-56px))] max-w-full">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-[15px] -translate-y-1/2 text-faint" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome, diagnóstico ou leito"
              aria-label="Buscar pacientes"
              className="field h-10 border-line bg-card pr-3 pl-9 text-sm"
            />
          </label>
        }
      />

      {compl.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 rounded-[10px] border border-primary bg-primary-soft py-3.5 pr-4 pl-[18px]">
          <span className="font-mono text-[11px] tracking-[0.1em] text-primary">COMPLEMENTO PEDIDO</span>
          <span className="min-w-[200px] flex-1">
            A central pediu complemento em {compl.length} {compl.length > 1 ? "pedidos" : "pedido"}.
          </span>
          {compl.map((r) => (
            <Link
              key={r.req!.id}
              href={`/solicitante/pedidos/${r.req!.id}`}
              className="flex h-[34px] items-center rounded-[7px] bg-primary px-3.5 text-[13.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Responder · {r.name.split(" ")[0]}
            </Link>
          ))}
        </div>
      )}

      {/* Tabela (≥ 900px) */}
      <div className="hidden overflow-x-auto rounded-[10px] border bg-card min-[900px]:block">
        <div className={cn("grid min-w-[860px] gap-4 border-b px-5 py-3 font-mono text-[10.5px] tracking-[0.1em] text-faint", COLS)}>
          <span>LEITO</span>
          <span>PACIENTE</span>
          <span>DIAGNÓSTICO</span>
          <span>NEWS2</span>
          <span>FR · SpO₂ · PAS · FC</span>
          <span>PEDIDO DE VAGA</span>
        </div>
        {shown.length === 0 && <p className="p-12 text-center text-muted-foreground">Nenhum paciente encontrado.</p>}
        {shown.map((r) => (
          <Link
            key={r.id}
            href={`/solicitante/pacientes/${r.id}`}
            className={cn("-mt-px grid min-w-[860px] items-center gap-4 border-t px-5 py-4 text-foreground transition-colors hover:bg-panel2", COLS)}
          >
            <span className="font-mono text-xl font-medium">{r.bed}</span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[15.5px] font-medium">{r.name}</span>
              <span className="text-[12.5px] text-muted-foreground">{r.meta}</span>
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate">{r.dx}</span>
              <span className="text-[12.5px] text-muted-foreground">internado {r.admitted}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className={cn("font-mono text-[26px] leading-none font-medium", r.band ? scoreText[r.band] : "text-line2")}>
                {r.score !== null ? pad2(r.score) : "—"}
              </span>
              {r.params.length > 0 && <News2Bars params={r.params} size="sm" />}
            </div>
            <Vitals4 params={r.params} />
            <div>{r.req ? <StatusBadge status={r.req.status} size="md" className="h-6" /> : <span className="font-mono text-faint">—</span>}</div>
          </Link>
        ))}
      </div>

      {/* Cartões (< 900px) */}
      <div className="flex flex-col gap-2 min-[900px]:hidden">
        {shown.length === 0 && <p className="p-10 text-center text-muted-foreground">Nenhum paciente encontrado.</p>}
        {shown.map((r) => (
          <Link
            key={r.id}
            href={`/solicitante/pacientes/${r.id}`}
            className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-[10px] border bg-card p-3.5 text-foreground transition-colors hover:bg-panel2"
          >
            <div className="flex h-[52px] flex-col items-center justify-center rounded-lg border">
              <span className="font-mono text-[9px] tracking-[0.1em] text-faint">LEITO</span>
              <span className="font-mono text-base font-medium">{r.bed}</span>
            </div>
            <div className="flex min-w-0 flex-col gap-[3px]">
              <span className="truncate text-[15.5px] font-medium">{r.name}</span>
              <span className="truncate text-[13px] text-muted-foreground">{r.dx}</span>
              {r.req && <StatusBadge status={r.req.status} size="sm" className="mt-[3px] self-start" />}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span className={cn("font-mono text-[30px] leading-[0.9] font-medium", r.band ? scoreText[r.band] : "text-line2")}>
                {r.score !== null ? pad2(r.score) : "—"}
              </span>
              {r.params.length > 0 && <News2Bars params={r.params} size="xs" />}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
