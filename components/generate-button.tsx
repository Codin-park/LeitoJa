"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const STEPS = ["Lendo o prontuário…", "Calculando NEWS2…", "Organizando o resumo clínico…", "Conferindo as fontes de cada afirmação…", "Checando pendências…"];

export function GenerateButton({ patientId }: { patientId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2200);
    return () => clearInterval(t);
  }, [loading]);

  async function run() {
    setLoading(true);
    setStep(0);
    try {
      const res = await fetch("/api/gerar-pedido", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ patient_id: patientId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro ao gerar pedido");
      router.push(`/solicitante/pedidos/${data.id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao gerar pedido");
      setLoading(false);
    }
  }

  return (
    <div>
      <Button size="lg" className="h-11 w-full text-[15px]" onClick={run} disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {loading ? "Montando pedido…" : "Solicitar vaga"}
      </Button>
      <p className="mt-2 min-h-5 text-center text-xs text-muted-foreground" aria-live="polite">
        {loading ? STEPS[step] : "A IA monta o pedido a partir do prontuário. Você revisa antes de enviar."}
      </p>
    </div>
  );
}
