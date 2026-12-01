/**
 * Recria a DEMONSTRAÇÃO inteira: pacientes, contas de teste e uma fila com pedidos
 * de prioridades variadas, gerados pela IA de verdade (com datas de agora).
 *
 * Uso: npm run seed:demo      (APAGA todos os pedidos e pacientes atuais)
 * Leva ~1 minuto: cada pedido é uma chamada ao Gemini.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import type { PatientRecord } from "../lib/types";

/** Diagnóstico, gravidade dentro do cenário (0 leve, 1 moderado, 2 grave) e há quantos minutos foi enviado. */
const QUEUE: { match: string; sev: number; minutesAgo: number }[] = [
  { match: "IAM com supra", sev: 2, minutesAgo: 8 },
  { match: "Abdome agudo obstrutivo", sev: 1, minutesAgo: 15 },
  { match: "AVC", sev: 1, minutesAgo: 25 },
  { match: "Traumatismo", sev: 0, minutesAgo: 30 },
  { match: "DPOC", sev: 1, minutesAgo: 40 },
  { match: "Pneumonia aspirativa", sev: 0, minutesAgo: 50 },
  { match: "Insuficiência cardíaca", sev: 0, minutesAgo: 55 },
  { match: "Pancreatite", sev: 0, minutesAgo: 70 },
];

async function main() {
  // Importados depois do dotenv: o modelo de IA lê a chave ao carregar.
  const { createClient } = await import("@supabase/supabase-js");
  const { seed } = await import("./seed");
  const { generateTransferRequest } = await import("../lib/ai/generate");
  const { news2FromObservations } = await import("../lib/news2");
  const { requestRow } = await import("../lib/request-row");

  await seed();

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data } = await db.from("patients").select("*");
  const patients = (data ?? []) as PatientRecord[];
  const score = (p: PatientRecord) => news2FromObservations(p.observations)?.score ?? 0;

  /** Paciente do cenário na gravidade pedida (ordenando pelo NEWS2); se o diagnóstico só existe numa gravidade, usa essa. */
  function pick(match: string, sev: number) {
    const group = patients.filter((p) => p.conditions[0]?.code.text.includes(match)).sort((a, b) => score(a) - score(b));
    return group.at(Math.min(sev, group.length - 1));
  }

  async function generate(item: (typeof QUEUE)[number]) {
    const p = pick(item.match, item.sev);
    if (!p) return `✘ ${item.match}: paciente não encontrado`;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const draft = await generateTransferRequest(p);
        const sent = new Date(Date.now() - item.minutesAgo * 60_000).toISOString();
        const { data: row, error } = await db.from("transfer_requests").insert(requestRow(p, draft, "enviado", sent)).select("id").single();
        if (error) throw error;
        await db.from("request_events").insert([
          { request_id: row.id, type: "criado", actor: "solicitante", created_at: sent },
          { request_id: row.id, type: "enviado", actor: "solicitante", created_at: sent },
        ]);
        return `✔ ${item.match} → ${draft.priority} · NEWS2 ${draft.news2?.score ?? "—"}`;
      } catch (e) {
        if (attempt === 2) return `✘ ${item.match}: ${e instanceof Error ? e.message.slice(0, 120) : e}`;
      }
    }
    return "";
  }

  // 4 por vez, para não estourar o limite de requisições do Gemini.
  const results: string[] = [];
  for (let i = 0; i < QUEUE.length; i += 4) results.push(...(await Promise.all(QUEUE.slice(i, i + 4).map(generate))));
  results.forEach((r) => console.log(r));

  const { data: queue } = await db.from("transfer_requests").select("priority").eq("status", "enviado");
  const mix = (queue ?? []).reduce<Record<string, number>>((acc, r) => ((acc[r.priority] = (acc[r.priority] ?? 0) + 1), acc), {});
  console.log(`✔ Fila pronta: ${queue?.length ?? 0} pedidos ·`, Object.entries(mix).sort().map(([k, v]) => `${k}: ${v}`).join(" · "));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
