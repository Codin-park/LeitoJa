"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { answerComplement } from "@/app/actions/pedidos";
import { cn } from "@/lib/utils";

export function ComplementReply({ id, question }: { id: string; question: string }) {
  const router = useRouter();
  const [answer, setAnswer] = useState("");
  const [pending, start] = useTransition();
  const ready = !!answer.trim() && !pending;

  function submit() {
    if (!ready) return;
    start(async () => {
      try {
        await answerComplement(id, answer);
        toast.success("Resposta enviada à central");
        setAnswer("");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Erro ao responder");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-primary bg-primary-soft p-[18px]">
      <span className="font-mono text-[11px] tracking-[0.1em] text-primary">A CENTRAL PEDIU COMPLEMENTO</span>
      <p className="text-base leading-normal">“{question}”</p>
      <textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        rows={3}
        placeholder="Sua resposta para a central"
        aria-label="Resposta para a central"
        className="field resize-y px-3.5 py-3 text-[15px] leading-[1.55]"
      />
      <button
        onClick={submit}
        aria-disabled={!ready}
        className={cn(
          "h-[42px] self-end rounded-lg bg-primary px-[18px] text-sm font-semibold text-primary-foreground transition-opacity",
          ready ? "hover:opacity-90" : "cursor-not-allowed opacity-50",
        )}
      >
        {pending ? "Enviando…" : "Responder e reenviar"}
      </button>
    </div>
  );
}
