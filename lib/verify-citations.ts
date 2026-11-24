import type { Segment } from "./prontuario/segment";

/** Normaliza para comparação: minúsculas, sem acentos, espaços colapsados. */
export function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[“”"']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export type Cited = { source_id: string; quote: string };
export type Rejected<T> = { item: T; reason: string };

/**
 * Uma citação é válida se o `source_id` existe E a `quote` aparece literalmente
 * (após normalização) no texto do trecho. Caso contrário, a afirmação é descartada.
 */
export function checkCitation(c: Cited, byId: Map<string, Segment>): string | null {
  const seg = byId.get(c.source_id);
  if (!seg) return `fonte inexistente: ${c.source_id}`;
  const q = normalize(c.quote);
  if (q.length < 2) return "citação vazia";
  if (!normalize(seg.text).includes(q)) return `citação não encontrada em ${c.source_id}`;
  return null;
}

export function verifyAll<T extends Cited>(items: T[], segments: Segment[]) {
  const byId = new Map(segments.map((s) => [s.id, s]));
  const valid: T[] = [];
  const rejected: Rejected<T>[] = [];
  for (const it of items) {
    const err = checkCitation(it, byId);
    if (err) rejected.push({ item: it, reason: err });
    else valid.push(it);
  }
  return { valid, rejected };
}
