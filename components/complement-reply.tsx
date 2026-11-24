"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { answerComplement } from "@/app/actions/pedidos";

export function ComplementReply({ id, question }: { id: string; question: string }) {
  const router = useRouter();
  const [answer, setAnswer] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="rounded-xl bg-foreground p-4 text-background sm:p-5">
      <p className="text-xs font-medium tracking-wide text-background/70 uppercase">A central pediu um complemento</p>
      <p className="mt-1.5 text-[15px] font-medium">“{question}”</p>
      <Textarea
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        rows={3}
        placeholder="Escreva a resposta para a central…"
        className="mt-3 border-background/20 bg-background text-foreground"
      />
      <div className="mt-3 flex justify-end">
        <Button
          variant="secondary"
          disabled={pending || !answer.trim()}
          onClick={() =>
            start(async () => {
              try {
                await answerComplement(id, answer);
                toast.success("Resposta enviada. O pedido voltou para a fila.");
                router.refresh();
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Erro ao responder");
              }
            })
          }
        >
          Responder e reenviar
        </Button>
      </div>
    </div>
  );
}
