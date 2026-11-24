"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "./severity";
import { Waiting } from "./time-ago";
import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/lib/types";

const STEPS = ["Lendo prontuário…", "Calculando NEWS2…", "Organizando o resumo clínico…", "Conferindo as fontes…", "Checando pendências…"];

const card = "flex flex-col gap-3.5 rounded-[10px] border bg-card p-[18px]";
const cta =
  "flex h-11 items-center justify-center rounded-lg bg-primary text-[14.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-default";

/** Cartão "PEDIDO DE VAGA" do prontuário: pedido aberto, gerar com a IA, ou erro da geração. */
export function RequestCard({
  patientId,
  open,
}: {
  patientId: string;
  open: { id: string; status: RequestStatus; since: string } | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2200);
    return () => clearInterval(t);
  }, [loading]);

  if (open) {
    return (
      <div className={card}>
        <div className="flex items-center justify-between gap-2">
          <span className="label-mono">Pedido de vaga</span>
          <StatusBadge status={open.status} />
        </div>
        <p className="text-pretty text-muted-foreground">
          {open.status === "rascunho" ? (
            "Rascunho gerado pela IA, aguardando revisão."
          ) : open.status === "complemento_solicitado" ? (
            "A central pediu informações adicionais."
          ) : (
            <>
              Enviado à central há <Waiting from={open.since} />.
            </>
          )}
        </p>
        <Link href={`/solicitante/pedidos/${open.id}`} className={cta}>
          {open.status === "rascunho" ? "Revisar e enviar" : open.status === "complemento_solicitado" ? "Responder a central" : "Ver pedido"}
        </Link>
      </div>
    );
  }

  async function run() {
    setLoading(true);
    setError(null);
    setStep(0);
    try {
      const res = await fetch("/api/gerar-pedido", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ patient_id: patientId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "A IA não conseguiu gerar o pedido. Tente novamente.");
      router.push(`/solicitante/pedidos/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "A IA não conseguiu gerar o pedido. Tente novamente.");
      setLoading(false);
    }
  }

  if (error) {
    return (
      <div className={cn(card, "border-sev-alto-line")} role="alert">
        <div className="flex items-center justify-between gap-2">
          <span className="label-mono">Pedido de vaga</span>
          <span className="inline-flex h-[22px] items-center rounded-[4px] border border-sev-alto px-2 font-mono text-[10.5px] tracking-[0.08em] text-sev-alto">
            FALHA NA GERAÇÃO
          </span>
        </div>
        <p className="text-pretty text-muted-foreground">{error}</p>
        <button onClick={run} className={cta}>
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <div className={card}>
      <div className="flex items-center justify-between gap-2">
        <span className="label-mono">Pedido de vaga</span>
      </div>
      <p className="text-pretty text-muted-foreground" aria-live="polite">
        A IA monta o rascunho a partir do prontuário, com fonte para cada afirmação.
      </p>
      <button onClick={run} disabled={loading} className={cn(cta, loading && "opacity-60 hover:opacity-60")}>
        {loading ? STEPS[step] : "Gerar pedido de vaga"}
      </button>
    </div>
  );
}
