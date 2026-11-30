const TZ = "America/Sao_Paulo";

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: TZ });

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

export function ageFrom(birthDate: string) {
  const b = new Date(birthDate);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

export function timeAgo(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h}h${min % 60 ? ` ${min % 60}min` : ""}`;
  return `há ${Math.floor(h / 24)}d`;
}

export const num = (v: number) => v.toLocaleString("pt-BR");

export const pad2 = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, "0");

/** Minutos → "HH:MM" (estilo monitor). */
export const hhmm = (min: number) => `${pad2(min / 60)}:${pad2(min % 60)}`;

/** Minutos entre duas datas ISO (ou até agora). */
export const minutesBetween = (from: string, to?: string | null) =>
  Math.max(0, Math.floor(((to ? new Date(to).getTime() : Date.now()) - new Date(from).getTime()) / 60000));

/** "42 min" · "1h 05" */
export const durationShort = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h ${pad2(min % 60)}`);

export const fmtDayMonth = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: TZ });

/** "23/11 21:40" — carimbo compacto para a interface. */
export const fmtStamp = (iso: string) => fmtDateTime(iso).replace(",", "");
