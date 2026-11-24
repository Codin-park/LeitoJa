import "server-only";
import { userDb } from "./supabase/server";
import type { Hospital, PatientRecord, RequestEvent, TransferRequest } from "./types";

const PRIO_ORDER = { P1: 0, P2: 1, P3: 2, P4: 3 } as const;

/** Fila: prioridade → NEWS2 (desc) → quem espera há mais tempo. */
export function sortQueue<T extends Pick<TransferRequest, "priority" | "news2_score" | "sent_at">>(rows: T[]) {
  return [...rows].sort(
    (a, b) =>
      PRIO_ORDER[a.priority ?? "P4"] - PRIO_ORDER[b.priority ?? "P4"] ||
      (b.news2_score ?? -1) - (a.news2_score ?? -1) ||
      (a.sent_at ?? "").localeCompare(b.sent_at ?? ""),
  );
}

export async function getHospitals() {
  const { data, error } = await (await userDb()).from("hospitals").select("*").order("name");
  if (error) throw new Error(error.message);
  return data as Hospital[];
}

export async function getPatients() {
  const { data, error } = await (await userDb()).from("patients").select("*").order("admitted_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as PatientRecord[];
}

export async function getPatient(id: string) {
  const { data } = await (await userDb()).from("patients").select("*").eq("id", id).maybeSingle();
  return data as PatientRecord | null;
}

export async function getRequests(filter?: { patient_id?: string; statuses?: string[] }) {
  let q = (await userDb()).from("transfer_requests").select("*").order("created_at", { ascending: false });
  if (filter?.patient_id) q = q.eq("patient_id", filter.patient_id);
  if (filter?.statuses) q = q.in("status", filter.statuses);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data as TransferRequest[];
}

export async function getRequest(id: string) {
  const supa = await userDb();
  const { data: req } = await supa.from("transfer_requests").select("*").eq("id", id).maybeSingle();
  if (!req) return null;
  const [{ data: patient }, { data: events }] = await Promise.all([
    supa.from("patients").select("*").eq("id", req.patient_id).single(),
    supa.from("request_events").select("*").eq("request_id", id).order("created_at"),
  ]);
  return { request: req as TransferRequest, patient: patient as PatientRecord, events: (events ?? []) as RequestEvent[] };
}

export async function getEvents() {
  const { data, error } = await (await userDb()).from("request_events").select("*").order("created_at");
  if (error) throw new Error(error.message);
  return data as RequestEvent[];
}
