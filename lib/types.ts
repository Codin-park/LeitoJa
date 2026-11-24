// Tipos inspirados em FHIR R4 (simplificados para o MVP).

export type Coding = { system: string; code: string; display?: string };

export type FhirPatient = {
  resourceType: "Patient";
  id: string;
  identifier: { system: string; value: string }[];
  name: { text: string }[];
  gender: "male" | "female";
  birthDate: string;
};

export type FhirCondition = {
  resourceType: "Condition";
  id: string;
  code: { text: string; coding?: Coding[] };
  clinicalStatus: "active" | "resolved";
  category: "diagnostico-principal" | "comorbidade" | "diagnostico-secundario";
  onsetDateTime?: string;
};

export type ObservationCategory = "vital-signs" | "laboratory" | "imaging" | "exam";

export type FhirObservation = {
  resourceType: "Observation";
  id: string;
  category: ObservationCategory;
  code: { text: string; coding?: Coding[] };
  effectiveDateTime: string;
  valueQuantity?: { value: number; unit: string };
  valueString?: string;
  valueBoolean?: boolean;
  component?: { code: { text: string; coding?: Coding[] }; valueQuantity: { value: number; unit: string } }[];
  interpretation?: string;
};

export type FhirMedicationStatement = {
  resourceType: "MedicationStatement";
  id: string;
  medication: { text: string };
  dosage: string;
  status: "active" | "stopped";
  effectiveDateTime?: string;
};

export type ClinicalNote = {
  id: string;
  author: string;
  datetime: string;
  text: string;
};

export type Hospital = {
  id: string;
  name: string;
  city: string;
  kind: "solicitante" | "destino";
  specialties: string[];
};

export type PatientRecord = {
  id: string;
  hospital_id: string;
  bed_label: string;
  admitted_at: string;
  patient: FhirPatient;
  conditions: FhirCondition[];
  observations: FhirObservation[];
  medications: FhirMedicationStatement[];
  notes: ClinicalNote[];
};

export type RequestStatus = "rascunho" | "enviado" | "complemento_solicitado" | "aprovado" | "negado";
export type Priority = "P1" | "P2" | "P3" | "P4";
export type News2Band = "baixo" | "medio" | "alto";

export type Claim = { text: string; source_id: string; quote: string; edited?: boolean };
export type RelevantExam = { name: string; value: string; datetime: string; source_id: string };
export type PendingItem = { item: string; why: string; resolved: boolean };

export type TransferRequest = {
  id: string;
  patient_id: string;
  origin_hospital_id: string;
  status: RequestStatus;
  reason: string | null;
  specialty: string | null;
  bed_type: string | null;
  summary_claims: Claim[];
  vitals_snapshot: Record<string, unknown>;
  relevant_exams: RelevantExam[];
  news2_score: number | null;
  news2_breakdown: unknown;
  news2_band: News2Band | null;
  priority: Priority | null;
  pending_items: PendingItem[];
  short_summary: Claim[];
  reason_source: { source_id: string; quote: string } | null;
  priority_rationale: string | null;
  ai_model: string | null;
  ai_raw: unknown;
  destination_hospital_id: string | null;
  denial_reason_code: string | null;
  denial_reason_text: string | null;
  sent_at: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
};

export type RequestEvent = {
  id: string;
  request_id: string;
  type: "criado" | "enviado" | "complemento_pedido" | "complemento_respondido" | "aprovado" | "negado";
  actor: "solicitante" | "central";
  message: string | null;
  created_at: string;
};

// Códigos LOINC usados para sinais vitais (NEWS2 depende deles).
export const LOINC = {
  respRate: "9279-1",
  spo2: "59408-5",
  o2Supplement: "3150-0",
  temperature: "8310-5",
  bloodPressure: "85354-9",
  systolic: "8480-6",
  diastolic: "8462-4",
  heartRate: "8867-4",
  consciousness: "ACVPU", // código local (escala ACVPU)
} as const;

export const SPECIALTIES = [
  "Clínica Médica",
  "Cardiologia",
  "Neurologia",
  "Pneumologia",
  "Cirurgia Geral",
  "Neurocirurgia",
  "Endocrinologia",
  "Gastroenterologia",
  "Terapia Intensiva",
] as const;

export const BED_TYPES = ["UTI adulto", "Unidade coronariana", "Semi-intensiva", "Enfermaria", "Centro cirúrgico"] as const;

export const DENIAL_REASONS = [
  { code: "sem_vaga", label: "Sem vaga disponível" },
  { code: "nao_justifica", label: "Quadro não justifica transferência" },
  { code: "dados_insuficientes", label: "Dados clínicos insuficientes" },
  { code: "fora_perfil", label: "Fora do perfil do serviço" },
  { code: "resolvivel_origem", label: "Resolvível na origem" },
  { code: "outro", label: "Outro" },
] as const;
