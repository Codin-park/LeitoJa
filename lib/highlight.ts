/** Encontra o trecho citado dentro do texto original, ignorando acentos/maiúsculas/espaços. */
export function findQuote(text: string, quote: string): [number, number] | null {
  const norm: string[] = [];
  const map: number[] = [];
  let lastSpace = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (/\s/.test(c)) {
      if (lastSpace) continue;
      lastSpace = true;
      norm.push(" ");
      map.push(i);
      continue;
    }
    lastSpace = false;
    for (const ch of c) {
      norm.push(ch);
      map.push(i);
    }
  }
  const q = quote.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const at = norm.join("").indexOf(q);
  if (at < 0 || !q) return null;
  return [map[at], map[at + q.length - 1] + 1];
}
