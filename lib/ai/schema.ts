import { z } from "zod";
import { BED_TYPES, SPECIALTIES } from "../types";

const cited = {
  source_id: z.string().describe("ID exato do trecho do prontuário, ex.: evo-2#3, sv2-fc, ex-1, cond-1"),
  quote: z.string().describe("Cópia LITERAL de parte do texto do trecho citado (sem parafrasear)"),
};

export const requestSchema = z.object({
  reason: z
    .object({ text: z.string().describe("Motivo da transferência, 1–2 frases"), ...cited })
    .describe("Por que o paciente precisa ser transferido (ex.: falta de UTI, de especialista, de exame)"),
  specialty: z.enum(SPECIALTIES),
  bed_type: z.enum(BED_TYPES),
  summary_claims: z
    .array(z.object({ text: z.string().describe("Uma afirmação clínica curta, em português claro"), ...cited }))
    .min(3)
    .max(10)
    .describe("Resumo clínico. Cada afirmação com sua fonte."),
  short_summary: z
    .array(z.object({ text: z.string().describe("Linha curta (máx. ~90 caracteres)"), ...cited }))
    .min(3)
    .max(5)
    .describe("Até 5 linhas para o card da central: quadro, gravidade, o que falta na origem"),
  relevant_exam_ids: z.array(z.string()).describe("IDs dos exames (ex-N) relevantes para a decisão"),
  priority: z.enum(["P1", "P2", "P3", "P4"]),
  priority_rationale: z.string().describe("Justificativa curta da prioridade"),
  pending_items: z
    .array(z.object({ item: z.string().describe("O que falta, ex.: 'Gasometria arterial recente'"), why: z.string() }))
    .describe("O que falta no prontuário para o regulador aprovar com segurança. Lista vazia se nada faltar."),
});

export type GeneratedRequest = z.infer<typeof requestSchema>;
