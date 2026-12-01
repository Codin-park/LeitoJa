/**
 * Seed do LeitoJá — gera hospitais e ~30 pacientes 100% FICTÍCIOS.
 * Uso: npm run seed   (lê NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY de .env.local)
 *
 * Determinístico (faker.seed), sem IA. 10 cenários × 3 gravidades.
 * Alguns pacientes têm LACUNAS de propósito (sem gasometria, sem ECG, sinais antigos)
 * para a checklist de pendências ter o que apontar.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { faker } from "@faker-js/faker/locale/pt_BR";
import { createClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";
import { upsertDemoUsers } from "./demo-users";
import {
  LOINC,
  type ClinicalNote,
  type FhirCondition,
  type FhirMedicationStatement,
  type FhirObservation,
  type FhirPatient,
} from "../lib/types";

faker.seed(42);

const NOW = Date.now();
const hoursAgo = (h: number) => new Date(NOW - h * 3600_000).toISOString();
const fmtHora = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

type Sev = 0 | 1 | 2; // 0 leve · 1 moderado · 2 grave
const pick = <T,>(sev: Sev, a: T, b: T, c: T): T => [a, b, c][sev];

// ---------- Hospitais ----------
const HOSPITALS = [
  { name: "Hospital Municipal de Serra Azul", city: "Serra Azul", kind: "solicitante", specialties: [] },
  { name: "Hospital São Lucas do Vale", city: "Vale do Ipê", kind: "solicitante", specialties: [] },
  { name: "Santa Casa de Rio Claro do Sul", city: "Rio Claro do Sul", kind: "solicitante", specialties: [] },
  {
    name: "Hospital Regional Central",
    city: "Capital",
    kind: "destino",
    specialties: ["Clínica Médica", "Terapia Intensiva", "Cirurgia Geral", "Pneumologia", "Gastroenterologia", "Endocrinologia"],
  },
  {
    name: "Hospital Universitário Vale Verde",
    city: "Vale Verde",
    kind: "destino",
    specialties: ["Clínica Médica", "Neurologia", "Pneumologia", "Endocrinologia", "Terapia Intensiva", "Gastroenterologia"],
  },
  {
    name: "Instituto Cardiológico Horizonte",
    city: "Capital",
    kind: "destino",
    specialties: ["Cardiologia", "Terapia Intensiva"],
  },
  {
    name: "Hospital Estadual Norte",
    city: "Porto Norte",
    kind: "destino",
    specialties: ["Clínica Médica", "Cirurgia Geral", "Terapia Intensiva", "Pneumologia"],
  },
  {
    name: "Hospital Neuro & Trauma Serra",
    city: "Serra Alta",
    kind: "destino",
    specialties: ["Neurologia", "Neurocirurgia", "Terapia Intensiva", "Cirurgia Geral"],
  },
] as const;

// ---------- Builders FHIR ----------
type Vitals = { rr: number; spo2: number; o2: boolean; temp: number; sbp: number; dbp: number; hr: number; acvpu: string };

function vitalObs(prefix: string, at: string, v: Vitals): FhirObservation[] {
  const loinc = (code: string, display: string) => [{ system: "http://loinc.org", code, display }];
  return [
    { resourceType: "Observation", id: `${prefix}-fr`, category: "vital-signs", code: { text: "Frequência respiratória", coding: loinc(LOINC.respRate, "Respiratory rate") }, effectiveDateTime: at, valueQuantity: { value: v.rr, unit: "irpm" } },
    { resourceType: "Observation", id: `${prefix}-spo2`, category: "vital-signs", code: { text: "SpO2", coding: loinc(LOINC.spo2, "Oxygen saturation") }, effectiveDateTime: at, valueQuantity: { value: v.spo2, unit: "%" } },
    { resourceType: "Observation", id: `${prefix}-o2`, category: "vital-signs", code: { text: "Oxigênio suplementar", coding: loinc(LOINC.o2Supplement, "Inhaled oxygen") }, effectiveDateTime: at, valueBoolean: v.o2 },
    { resourceType: "Observation", id: `${prefix}-tax`, category: "vital-signs", code: { text: "Temperatura axilar", coding: loinc(LOINC.temperature, "Body temperature") }, effectiveDateTime: at, valueQuantity: { value: v.temp, unit: "°C" } },
    {
      resourceType: "Observation", id: `${prefix}-pa`, category: "vital-signs", code: { text: "Pressão arterial", coding: loinc(LOINC.bloodPressure, "Blood pressure panel") }, effectiveDateTime: at,
      component: [
        { code: { text: "PAS", coding: loinc(LOINC.systolic, "Systolic") }, valueQuantity: { value: v.sbp, unit: "mmHg" } },
        { code: { text: "PAD", coding: loinc(LOINC.diastolic, "Diastolic") }, valueQuantity: { value: v.dbp, unit: "mmHg" } },
      ],
    },
    { resourceType: "Observation", id: `${prefix}-fc`, category: "vital-signs", code: { text: "Frequência cardíaca", coding: loinc(LOINC.heartRate, "Heart rate") }, effectiveDateTime: at, valueQuantity: { value: v.hr, unit: "bpm" } },
    { resourceType: "Observation", id: `${prefix}-acvpu`, category: "vital-signs", code: { text: "Nível de consciência (ACVPU)", coding: [{ system: "local", code: LOINC.consciousness }] }, effectiveDateTime: at, valueString: v.acvpu },
  ];
}

type Exam = {
  tag: string; // usado para gerar lacunas (ex.: "gaso", "ecg")
  text: string;
  category: "laboratory" | "imaging" | "exam";
  value?: number;
  unit?: string;
  valueString?: string;
  hoursAgo: number;
};

type Scenario = {
  key: string;
  ageRange: [number, number];
  build: (sev: Sev, ctx: { name: string; age: number; sex: "male" | "female" }) => {
    main: string;
    comorbidities: string[];
    meds: [string, string][];
    vitalsOld: Vitals;
    vitalsNew: Vitals;
    exams: Exam[];
    notes: (t: { old: string; new: string; admit: string }) => [number, string][]; // [horasAtrás, texto]
    admittedHoursAgo: number;
  };
};

const SCENARIOS: Scenario[] = [
  {
    key: "sepse-pulmonar",
    ageRange: [45, 82],
    build: (sev, { age }) => ({
      main: "Pneumonia comunitária com sepse",
      comorbidities: pick(sev, ["HAS"], ["HAS", "DM2"], ["HAS", "DM2", "DRC estágio 3"]),
      meds: [
        ["Ceftriaxona", "1 g EV 12/12h"],
        ["Azitromicina", "500 mg VO 1x/dia"],
        ["Dipirona", "1 g EV 6/6h se febre"],
        ...(sev === 2 ? ([["Noradrenalina", "0,1 mcg/kg/min em BIC"]] as [string, string][]) : []),
        ["Enoxaparina", "40 mg SC 1x/dia"],
      ],
      vitalsOld: { rr: pick(sev, 20, 22, 24), spo2: pick(sev, 95, 93, 92), o2: sev > 0, temp: 38.4, sbp: pick(sev, 124, 112, 104), dbp: pick(sev, 78, 70, 62), hr: pick(sev, 96, 104, 112), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 21, 24, 28), spo2: pick(sev, 95, 92, 89), o2: sev > 0, temp: pick(sev, 37.9, 38.6, 39.1), sbp: pick(sev, 120, 104, 88), dbp: pick(sev, 76, 64, 50), hr: pick(sev, 98, 112, 128), acvpu: pick(sev, "A", "A", "C") },
      exams: [
        { tag: "hemo", text: "Leucócitos", category: "laboratory", value: pick(sev, 13800, 17200, 23400), unit: "/mm³", hoursAgo: 10 },
        { tag: "pcr", text: "PCR", category: "laboratory", value: pick(sev, 98, 186, 312), unit: "mg/L", hoursAgo: 10 },
        { tag: "lactato", text: "Lactato", category: "laboratory", value: pick(sev, 1.6, 2.8, 4.6), unit: "mmol/L", hoursAgo: 8 },
        { tag: "creat", text: "Creatinina", category: "laboratory", value: pick(sev, 1.0, 1.5, 2.4), unit: "mg/dL", hoursAgo: 10 },
        { tag: "gaso", text: "Gasometria arterial", category: "laboratory", valueString: pick(sev, "pH 7,41 / pCO2 36 / pO2 78 / HCO3 23", "pH 7,36 / pCO2 33 / pO2 64 / HCO3 19", "pH 7,28 / pCO2 30 / pO2 56 / HCO3 15"), hoursAgo: 8 },
        { tag: "rx", text: "RX de tórax", category: "imaging", valueString: pick(sev, "consolidação em base D", "consolidação em base D e língula", "consolidação bilateral, + extensa à D, derrame pleural pequeno à D"), hoursAgo: 20 },
      ],
      notes: (t) => [
        [30, `Admissão PS: pcte ${age}a, tosse produtiva há 5d, febre, dispneia progressiva. Ao exame REG, corado, desidratado +/4+, MV+ c/ crepitantes em base D. Iniciado ATB (ceftri + azitro), hidratação. Solicitado labs + RX.`],
        [14, `Evol: mantém febre (38,4 ${t.old}). Taquipneico. ${sev > 0 ? "Necessitou O2 cateter 3L/min." : "Em ar ambiente."} RX c/ consolidação base D. Aguardo culturas (hemocult colhidas?? confirmar c/ enf).`],
        [2, sev === 2
          ? `Piora clínica. PA 88x50, FC 128, FR 28, sat 89% c/ O2 em máscara. Sonolento mas desperta ao chamado. Lactato 4,6. Iniciada nora 0,1. Pcte grave, necessita UTI - nao temos leito de UTI nesta unidade. Solicito transferência.`
          : sev === 1
          ? `Pcte c/ piora do padrão resp., sat 92% c/ O2 3L, FR 24. Lactato 2,8. PA 104x64 após volume. Sem resposta adequada ao ATB em 48h. Discuto transferência p/ serviço c/ suporte de maior complexidade.`
          : `Estável, afebril nas ult 6h? (37,9 às ${t.new}). Sat 95% em AA. Aceitando dieta. Familia pede transferência p/ cidade maior, avaliar.`],
      ],
      admittedHoursAgo: 32,
    }),
  },
  {
    key: "iam",
    ageRange: [48, 78],
    build: (sev, { age }) => ({
      main: pick(sev, "Síndrome coronariana aguda sem supra de ST", "IAM sem supra de ST", "IAM com supra de ST parede anterior"),
      comorbidities: pick(sev, ["HAS", "Dislipidemia"], ["HAS", "DM2", "Tabagismo"], ["HAS", "DM2", "Tabagismo", "IAM prévio (2019)"]),
      meds: [
        ["AAS", "300 mg VO ataque, depois 100 mg 1x/dia"],
        ["Clopidogrel", "300 mg VO ataque"],
        ["Enoxaparina", "1 mg/kg SC 12/12h"],
        ["Atorvastatina", "80 mg VO 1x/dia"],
        ...(sev >= 1 ? ([["Nitroglicerina", "EV em BIC 10 mcg/min"]] as [string, string][]) : []),
        ["Metoprolol", "25 mg VO 12/12h"],
      ],
      vitalsOld: { rr: 18, spo2: 96, o2: false, temp: 36.4, sbp: pick(sev, 148, 156, 132), dbp: pick(sev, 90, 94, 84), hr: pick(sev, 82, 92, 98), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 18, 20, 24), spo2: pick(sev, 97, 95, 92), o2: sev === 2, temp: 36.5, sbp: pick(sev, 138, 142, 98), dbp: pick(sev, 86, 88, 62), hr: pick(sev, 78, 96, 112), acvpu: "A" },
      exams: [
        { tag: "trop", text: "Troponina I ultrassensível", category: "laboratory", value: pick(sev, 28, 940, 12800), unit: "ng/L", hoursAgo: 6 },
        { tag: "ecg", text: "ECG 12 derivações", category: "exam", valueString: pick(sev, "ritmo sinusal, infra de ST 0,5 mm em V5-V6", "ritmo sinusal, infra de ST 1,5 mm em V4-V6 e DI/aVL", "supra de ST 3 mm V1-V5, imagem em espelho em DII/DIII/aVF"), hoursAgo: 7 },
        { tag: "creat", text: "Creatinina", category: "laboratory", value: pick(sev, 0.9, 1.2, 1.4), unit: "mg/dL", hoursAgo: 6 },
        { tag: "k", text: "Potássio", category: "laboratory", value: 4.3, unit: "mEq/L", hoursAgo: 6 },
      ],
      notes: (t) => [
        [8, `Pcte ${age}a, dor precordial em aperto há ${pick(sev, "6h", "4h", "2h30")}, irradiando p/ MSE, sudorese. ${pick(sev, "Dor melhorou c/ nitrato SL.", "Dor persistente apesar de nitrato.", "Dor intensa 10/10, refratária.")} Feito AAS + clopi. ECG: ${pick(sev, "infra discreto lateral", "infra lateral", "SUPRA ANTERIOR")}.`],
        [3, sev === 2
          ? `IAMCSST anterior, janela < 3h. Nao dispomos de hemodinâmica. Trombolítico CONTRAINDICADO (AVCh há 1a? - familiar refere, sem documento). PA 98x62, FC 112, sat 92% iniciado O2. Urgente transferência p/ ICP primária.`
          : `Evol: ${pick(sev, "assintomático", "dor recorrente às " + t.new, "")}. Trop ${pick(sev, "28 (limítrofe)", "940 - curva positiva", "")}. Indicado estratificação invasiva (CATE) - indisponível aqui.`],
      ],
      admittedHoursAgo: 9,
    }),
  },
  {
    key: "avc",
    ageRange: [55, 86],
    build: (sev, { age }) => ({
      main: "AVC isquêmico agudo",
      comorbidities: pick(sev, ["HAS"], ["HAS", "Fibrilação atrial"], ["HAS", "Fibrilação atrial", "DM2"]),
      meds: [
        ["AAS", "100 mg VO 1x/dia"],
        ["Sinvastatina", "40 mg VO à noite"],
        ["Losartana", "50 mg VO 12/12h (suspensa na admissão)"],
        ["SF 0,9%", "1000 mL EV 12/12h"],
      ],
      vitalsOld: { rr: 18, spo2: 95, o2: false, temp: 36.6, sbp: pick(sev, 168, 182, 196), dbp: pick(sev, 96, 102, 110), hr: pick(sev, 84, 108, 118), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 18, 20, 22), spo2: pick(sev, 96, 94, 93), o2: false, temp: 36.8, sbp: pick(sev, 158, 176, 204), dbp: pick(sev, 92, 98, 114), hr: pick(sev, 80, 104, 122), acvpu: pick(sev, "A", "C", "V") },
      exams: [
        { tag: "tc", text: "TC de crânio sem contraste", category: "imaging", valueString: pick(sev, "sem sinais de sangramento; hipodensidade lacunar em cápsula interna E", "sem sangramento; apagamento de sulcos em território de ACM E (ASPECTS 8)", "sem sangramento; sinal da artéria cerebral média hiperdensa à E, ASPECTS 7"), hoursAgo: 5 },
        { tag: "glic", text: "Glicemia capilar", category: "laboratory", value: pick(sev, 132, 148, 210), unit: "mg/dL", hoursAgo: 4 },
        { tag: "ecg", text: "ECG 12 derivações", category: "exam", valueString: pick(sev, "ritmo sinusal", "fibrilação atrial c/ RV alta", "fibrilação atrial c/ RV alta"), hoursAgo: 5 },
        { tag: "coag", text: "INR", category: "laboratory", value: 1.1, unit: "", hoursAgo: 5 },
      ],
      notes: () => [
        [6, `Pcte ${age}a trazido pelo SAMU, familiar refere ${pick(sev, "dificuldade p/ falar e fraqueza leve em MSD", "desvio de rima + hemiparesia D", "hemiplegia D + afasia global")} iniciado há ${pick(sev, "~5h", "~3h", "2h (ultima vez visto bem 2h antes)")}. NIHSS ${pick(sev, "4", "12", "19")}. TC sem sangramento.`],
        [1, sev === 0
          ? `Evol: déficit estável, NIHSS 4. Fora da janela p/ trombólise. Solicito vaga em unidade de AVC p/ investigação etiológica.`
          : `Pcte dentro da janela p/ trombólise/trombectomia?? ${pick(sev, "", "Unidade nao possui neurologista nem alteplase.", "PA 204x114 - nao controlada c/ captopril. Sonolento (responde a voz). Unidade sem neuro, sem trombectomia.")} URGENTE.`],
      ],
      admittedHoursAgo: 6,
    }),
  },
  {
    key: "dpoc",
    ageRange: [58, 84],
    build: (sev, { age }) => ({
      main: "DPOC exacerbada",
      comorbidities: pick(sev, ["Tabagismo (40 maços-ano)"], ["Tabagismo (50 maços-ano)", "HAS"], ["Tabagismo (60 maços-ano)", "HAS", "Cor pulmonale"]),
      meds: [
        ["Salbutamol + ipratrópio", "nebulização 4/4h"],
        ["Metilprednisolona", "40 mg EV 1x/dia"],
        ["Amoxicilina + clavulanato", "875/125 mg VO 12/12h"],
        ["Tiotrópio", "uso domiciliar (suspenso)"],
      ],
      vitalsOld: { rr: pick(sev, 22, 26, 28), spo2: pick(sev, 90, 88, 86), o2: true, temp: 37.2, sbp: 136, dbp: 82, hr: pick(sev, 98, 108, 116), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 22, 28, 32), spo2: pick(sev, 91, 87, 84), o2: true, temp: 37.4, sbp: pick(sev, 134, 128, 146), dbp: 80, hr: pick(sev, 96, 114, 124), acvpu: pick(sev, "A", "A", "C") },
      exams: [
        { tag: "gaso", text: "Gasometria arterial", category: "laboratory", valueString: pick(sev, "pH 7,38 / pCO2 48 / pO2 60 / HCO3 28", "pH 7,31 / pCO2 62 / pO2 54 / HCO3 31", "pH 7,22 / pCO2 84 / pO2 50 / HCO3 34"), hoursAgo: pick(sev, 20, 6, 3) },
        { tag: "rx", text: "RX de tórax", category: "imaging", valueString: "hiperinsuflação, sem consolidação", hoursAgo: 22 },
        { tag: "hemo", text: "Leucócitos", category: "laboratory", value: 12100, unit: "/mm³", hoursAgo: 22 },
      ],
      notes: () => [
        [24, `Pcte ${age}a, DPOC, tabagista ativo, piora da dispneia e expectoração purulenta há 3d. Uso de musc. acessória. Sibilos difusos. Iniciado NBZ, corticoide, ATB e O2 cat. 2L (alvo 88-92).`],
        [4, sev === 2
          ? `Evol: piora, FR 32, sonolento (confuso ao despertar), gaso c/ acidose resp. pH 7,22 pCO2 84. Tentado VNI - unidade só tem 1 aparelho, em uso. Necessita UTI / VNI vs IOT. Sem leito aqui.`
          : sev === 1
          ? `Evol: sem melhora após 24h. Gaso c/ acidose resp. (pH 7,31). Indicação de VNI, nao disponivel. Solicito transferência.`
          : `Evol: melhora parcial, FR 22, sat 91% c/ O2 2L. Gaso de ontem sem acidose. Pcte pede ir p/ hospital maior.`],
      ],
      admittedHoursAgo: 26,
    }),
  },
  {
    key: "icc",
    ageRange: [60, 88],
    build: (sev, { age }) => ({
      main: "Insuficiência cardíaca descompensada",
      comorbidities: pick(sev, ["HAS", "ICFEr (FE 40%)"], ["HAS", "ICFEr (FE 30%)", "Fibrilação atrial"], ["HAS", "ICFEr (FE 20%)", "Fibrilação atrial", "DRC estágio 3b"]),
      meds: [
        ["Furosemida", pick(sev, "40 mg EV 12/12h", "80 mg EV 8/8h", "BIC 20 mg/h")],
        ["Carvedilol", "6,25 mg VO 12/12h (suspenso?)"],
        ["Espironolactona", "25 mg VO 1x/dia"],
        ["Enalapril", "10 mg VO 12/12h"],
        ...(sev === 2 ? ([["Dobutamina", "5 mcg/kg/min em BIC"]] as [string, string][]) : []),
      ],
      vitalsOld: { rr: pick(sev, 22, 24, 26), spo2: pick(sev, 93, 91, 90), o2: sev > 0, temp: 36.2, sbp: pick(sev, 142, 118, 96), dbp: pick(sev, 88, 74, 60), hr: pick(sev, 92, 108, 118), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 20, 24, 30), spo2: pick(sev, 94, 92, 88), o2: sev > 0, temp: 36.3, sbp: pick(sev, 136, 108, 86), dbp: pick(sev, 84, 70, 54), hr: pick(sev, 88, 112, 124), acvpu: "A" },
      exams: [
        { tag: "bnp", text: "NT-proBNP", category: "laboratory", value: pick(sev, 2400, 8600, 21000), unit: "pg/mL", hoursAgo: 18 },
        { tag: "creat", text: "Creatinina", category: "laboratory", value: pick(sev, 1.2, 1.8, 2.9), unit: "mg/dL", hoursAgo: 18 },
        { tag: "na", text: "Sódio", category: "laboratory", value: pick(sev, 137, 131, 126), unit: "mEq/L", hoursAgo: 18 },
        { tag: "ecg", text: "ECG 12 derivações", category: "exam", valueString: pick(sev, "ritmo sinusal, BRE", "FA c/ RV 110", "FA c/ RV 120, BRE"), hoursAgo: 20 },
        { tag: "rx", text: "RX de tórax", category: "imaging", valueString: "cardiomegalia, congestão hilar bilateral" + (sev > 0 ? ", derrame pleural bilateral" : ""), hoursAgo: 20 },
      ],
      notes: () => [
        [22, `Pcte ${age}a c/ IC conhecida, ma adesão, dispneia aos minimos esforços e ortopneia há 1 sem. Edema MMII 3+/4+. Crepitantes até 1/2 campos. Iniciado furosemida EV.`],
        [3, sev === 2
          ? `Hipotenso (PA 86x54), extremidades frias, diurese 150 mL/12h. Perfil frio-úmido. Iniciada dobuta. Cr subindo (2,9). Precisa UTI/UCO c/ suporte. Nao temos.`
          : sev === 1
          ? `Resposta ruim ao diurético, Na 131, Cr 1,8. Sat 92% c/ O2. Solicito vaga em cardiologia.`
          : `Diurese boa, melhora da dispneia. Ainda c/ edema. Avaliar necessidade de transferência p/ otimização em serviço de cardio.`],
      ],
      admittedHoursAgo: 24,
    }),
  },
  {
    key: "cad",
    ageRange: [16, 45],
    build: (sev, { age }) => ({
      main: "Cetoacidose diabética",
      comorbidities: pick(sev, ["DM1"], ["DM1", "Depressão"], ["DM1", "Gestação 12 sem"]),
      meds: [
        ["Insulina regular", pick(sev, "0,1 UI/kg/h em BIC", "0,1 UI/kg/h em BIC", "0,14 UI/kg/h em BIC")],
        ["SF 0,9%", "1000 mL/h nas primeiras 2h"],
        ["KCl 19,1%", "20 mEq/L na hidratação"],
      ],
      vitalsOld: { rr: pick(sev, 22, 26, 30), spo2: 98, o2: false, temp: 36.9, sbp: pick(sev, 116, 102, 94), dbp: pick(sev, 72, 62, 56), hr: pick(sev, 104, 118, 132), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 20, 24, 28), spo2: 98, o2: false, temp: 37.1, sbp: pick(sev, 118, 104, 92), dbp: pick(sev, 74, 64, 54), hr: pick(sev, 98, 114, 126), acvpu: pick(sev, "A", "A", "C") },
      exams: [
        { tag: "glic", text: "Glicemia", category: "laboratory", value: pick(sev, 386, 512, 648), unit: "mg/dL", hoursAgo: 5 },
        { tag: "gaso", text: "Gasometria venosa", category: "laboratory", valueString: pick(sev, "pH 7,26 / HCO3 14", "pH 7,14 / HCO3 8", "pH 6,98 / HCO3 4"), hoursAgo: 5 },
        { tag: "k", text: "Potássio", category: "laboratory", value: pick(sev, 4.6, 3.4, 3.0), unit: "mEq/L", hoursAgo: 5 },
        { tag: "cet", text: "Cetonúria", category: "laboratory", valueString: pick(sev, "++", "+++", "++++"), hoursAgo: 6 },
      ],
      notes: () => [
        [7, `Pcte ${age}a, DM1, suspendeu insulina há 3d (sem $$ p/ comprar?). Náuseas, vômitos, dor abdominal, respiração de Kussmaul. Desidratado 3+/4+. HGT HI.`],
        [2, sev === 2
          ? `Gaso pH 6,98, K 3,0 - insulina pausada até repor K. Sonolenta, confusa. Gestante 12sem (BHCG + hoje). Precisa UTI. Sem bomba de infusão disponivel (só 1 em uso).`
          : sev === 1
          ? `CAD grave pH 7,14. K 3,4 em reposição. Necessita monitorização em UTI/semi. Unidade sem leito monitorizado.`
          : `CAD leve-moderada, respondendo ao protocolo. Glicemia em queda. Avaliar necessidade real de transferência.`],
      ],
      admittedHoursAgo: 8,
    }),
  },
  {
    key: "pancreatite",
    ageRange: [30, 70],
    build: (sev, { age }) => ({
      main: "Pancreatite aguda",
      comorbidities: pick(sev, ["Colelitíase"], ["Etilismo", "Colelitíase"], ["Etilismo", "Obesidade grau II"]),
      meds: [
        ["Ringer lactato", "250 mL/h"],
        ["Morfina", "2 mg EV 4/4h se dor"],
        ["Ondansetrona", "8 mg EV 8/8h"],
        ["Omeprazol", "40 mg EV 1x/dia"],
      ],
      vitalsOld: { rr: pick(sev, 18, 22, 24), spo2: pick(sev, 97, 95, 93), o2: false, temp: pick(sev, 37.2, 37.9, 38.2), sbp: pick(sev, 132, 118, 102), dbp: pick(sev, 82, 74, 64), hr: pick(sev, 92, 106, 118), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 18, 24, 28), spo2: pick(sev, 97, 94, 91), o2: sev === 2, temp: pick(sev, 37.0, 38.1, 38.6), sbp: pick(sev, 128, 110, 92), dbp: pick(sev, 80, 70, 56), hr: pick(sev, 88, 112, 126), acvpu: "A" },
      exams: [
        { tag: "lipase", text: "Lipase", category: "laboratory", value: pick(sev, 1240, 3800, 6200), unit: "U/L", hoursAgo: 26 },
        { tag: "pcr", text: "PCR", category: "laboratory", value: pick(sev, 42, 168, 290), unit: "mg/L", hoursAgo: 12 },
        { tag: "creat", text: "Creatinina", category: "laboratory", value: pick(sev, 0.9, 1.6, 2.2), unit: "mg/dL", hoursAgo: 12 },
        { tag: "usg", text: "USG de abdome", category: "imaging", valueString: pick(sev, "colelitíase, pâncreas edemaciado", "pâncreas aumentado, líquido peripancreático", "pâncreas aumentado, coleções peripancreáticas, ascite"), hoursAgo: 24 },
      ],
      notes: () => [
        [28, `Pcte ${age}a, dor epigástrica em faixa há 1d, vômitos. ${pick(sev, "Colelitíase conhecida.", "Etilista, ingesta ontem.", "Etilista pesado.")} Lipase > 3x LSN. Iniciada hidratação vigorosa.`],
        [5, sev === 2
          ? `Piora: oligúria, Cr 2,2, sat 91% iniciado O2, PA 92x56. Falência orgânica persistente > 24h?? (resp + renal). Precisa TC c/ contraste e UTI - nao temos tomografo.`
          : sev === 1
          ? `Persistência de SIRS (FC 112, Tax 38,1, leuco?). Cr 1,6. Sem TC na unidade. Solicito vaga p/ cirurgia/gastro.`
          : `Melhora da dor, aceitando dieta líquida. Precisa CPRE/colecistectomia - nao disponível. Solicito vaga eletiva.`],
      ],
      admittedHoursAgo: 30,
    }),
  },
  {
    key: "tce",
    ageRange: [18, 65],
    build: (sev, { age }) => ({
      main: "Traumatismo cranioencefálico",
      comorbidities: pick(sev, [], ["Etilismo"], ["Etilismo"]),
      meds: [
        ["Dipirona", "1 g EV 6/6h"],
        ["Fenitoína", "100 mg EV 8/8h"],
        ["Ondansetrona", "8 mg EV se náusea"],
      ],
      vitalsOld: { rr: 18, spo2: 97, o2: false, temp: 36.5, sbp: pick(sev, 132, 146, 158), dbp: pick(sev, 84, 88, 92), hr: pick(sev, 88, 84, 70), acvpu: pick(sev, "A", "A", "V") },
      vitalsNew: { rr: pick(sev, 16, 18, 10), spo2: pick(sev, 97, 96, 93), o2: sev === 2, temp: 36.6, sbp: pick(sev, 128, 150, 178), dbp: pick(sev, 82, 90, 96), hr: pick(sev, 82, 78, 56), acvpu: pick(sev, "A", "C", "P") },
      exams: [
        { tag: "tc", text: "TC de crânio sem contraste", category: "imaging", valueString: pick(sev, "sem lesões agudas", "contusão frontal D pequena, sem desvio de linha média", "hematoma extradural temporal E 2,5 cm c/ desvio de linha média 7 mm"), hoursAgo: 4 },
        { tag: "hb", text: "Hemoglobina", category: "laboratory", value: pick(sev, 13.8, 12.9, 11.2), unit: "g/dL", hoursAgo: 4 },
        { tag: "coag", text: "INR", category: "laboratory", value: 1.0, unit: "", hoursAgo: 4 },
      ],
      notes: () => [
        [5, `Pcte ${age}a, queda de moto s/ capacete (?), perda de consciência no local ${pick(sev, "breve", "~5 min", "~10 min")}. Glasgow na admissão ${pick(sev, "15", "13", "11")}. ${pick(sev, "Cefaleia leve.", "Vômitos 2x, cefaleia.", "Pupilas anisocóricas E > D.")}`],
        [1, sev === 2
          ? `Rebaixamento: Glasgow 8 (AO2 RV2 RM4), bradicárdico FC 56, PA 178x96 (Cushing?). Pupila E midriática. HED c/ desvio de linha média. URGENTE neurocirurgia. Avaliando IOT.`
          : sev === 1
          ? `Glasgow 13 -> 13, mantém confusão. TC c/ contusão frontal. Necessita avaliação neurocirúrgica e observação em serviço c/ neuro.`
          : `Glasgow 15, TC normal. Ainda c/ cefaleia leve. Familia pede transferência.`],
      ],
      admittedHoursAgo: 6,
    }),
  },
  {
    key: "abdome-agudo",
    ageRange: [40, 85],
    build: (sev, { age }) => ({
      main: pick(sev, "Suspeita de apendicite aguda", "Abdome agudo obstrutivo", "Abdome agudo perfurativo"),
      comorbidities: pick(sev, [], ["Cirurgia abdominal prévia (colectomia 2018)"], ["HAS", "Uso crônico de AINE"]),
      meds: [
        ["Dipirona", "1 g EV 6/6h"],
        ["Tramadol", "100 mg EV 8/8h"],
        ["SF 0,9%", "125 mL/h"],
        ...(sev > 0 ? ([["Ceftriaxona + metronidazol", "EV"]] as [string, string][]) : []),
      ],
      vitalsOld: { rr: pick(sev, 18, 20, 22), spo2: 97, o2: false, temp: pick(sev, 37.8, 37.4, 38.0), sbp: pick(sev, 128, 122, 112), dbp: pick(sev, 80, 76, 70), hr: pick(sev, 94, 102, 112), acvpu: "A" },
      vitalsNew: { rr: pick(sev, 18, 22, 26), spo2: pick(sev, 97, 96, 94), o2: false, temp: pick(sev, 38.0, 37.6, 38.8), sbp: pick(sev, 126, 116, 90), dbp: pick(sev, 78, 72, 56), hr: pick(sev, 96, 108, 128), acvpu: "A" },
      exams: [
        { tag: "hemo", text: "Leucócitos", category: "laboratory", value: pick(sev, 14200, 11800, 21500), unit: "/mm³", hoursAgo: 8 },
        { tag: "lactato", text: "Lactato", category: "laboratory", value: pick(sev, 1.2, 1.9, 3.8), unit: "mmol/L", hoursAgo: 6 },
        { tag: "rx", text: pick(sev, "USG de abdome", "RX de abdome agudo", "RX de tórax em ortostase"), category: "imaging", valueString: pick(sev, "apêndice não visualizado, líquido livre em FID", "distensão de alças de delgado c/ níveis hidroaéreos", "pneumoperitônio sob cúpulas diafragmáticas"), hoursAgo: 7 },
      ],
      notes: () => [
        [10, `Pcte ${age}a, dor abdominal ${pick(sev, "periumbilical migrando p/ FID", "difusa em cólica, parada de eliminação de gases e fezes há 2d", "súbita e intensa em epigástrio, generalizou")}. ${pick(sev, "Blumberg +.", "Distensão importante, RHA metálicos.", "Abdome em tábua.")}`],
        [2, sev === 2
          ? `Pneumoperitônio no RX. Hipotenso 90x56 após 2L de cristaloide. Lactato 3,8. Necessita laparotomia de urgência - unidade sem cirurgião de plantão hoje.`
          : `Necessita avaliação de cirurgia geral${sev === 1 ? ", SNG aberta c/ débito fecaloide 600 mL" : ""}. Unidade sem cirurgião.`],
      ],
      admittedHoursAgo: 11,
    }),
  },
  {
    key: "pnm-idoso",
    ageRange: [78, 95],
    build: (sev, { age }) => ({
      main: "Pneumonia aspirativa",
      comorbidities: pick(sev, ["Demência (Alzheimer)"], ["Demência (Alzheimer)", "HAS", "Acamado"], ["Sequela de AVC", "DM2", "Acamado", "Lesão por pressão sacral"]),
      meds: [
        ["Amoxicilina + clavulanato", "1 g EV 8/8h"],
        ["Quetiapina", "25 mg VO à noite"],
        ["Enoxaparina", "40 mg SC 1x/dia"],
        ["SF 0,9%", "80 mL/h"],
      ],
      vitalsOld: { rr: pick(sev, 20, 22, 24), spo2: pick(sev, 94, 92, 91), o2: sev > 0, temp: 37.8, sbp: pick(sev, 118, 108, 100), dbp: pick(sev, 70, 64, 60), hr: pick(sev, 90, 100, 108), acvpu: pick(sev, "A", "C", "C") },
      vitalsNew: { rr: pick(sev, 20, 24, 26), spo2: pick(sev, 94, 91, 90), o2: sev > 0, temp: pick(sev, 37.5, 38.2, 38.4), sbp: pick(sev, 116, 102, 94), dbp: pick(sev, 70, 60, 58), hr: pick(sev, 88, 106, 114), acvpu: pick(sev, "A", "C", "V") },
      exams: [
        { tag: "creat", text: "Creatinina", category: "laboratory", value: pick(sev, 1.1, 2.0, 3.1), unit: "mg/dL", hoursAgo: 16 },
        { tag: "ureia", text: "Ureia", category: "laboratory", value: pick(sev, 48, 112, 168), unit: "mg/dL", hoursAgo: 16 },
        { tag: "na", text: "Sódio", category: "laboratory", value: pick(sev, 138, 149, 156), unit: "mEq/L", hoursAgo: 16 },
        { tag: "rx", text: "RX de tórax", category: "imaging", valueString: "opacidade em base D", hoursAgo: 30 },
      ],
      notes: () => [
        [36, `Pcte ${age}a, institucionalizada, ${pick(sev, "demência moderada", "demência avançada, acamada", "sequela de AVC, acamada, dieta por SNE")}. Engasgos frequentes, febre e tosse há 2d. Iniciado ATB.`],
        [4, sev === 0
          ? `Evol estável, afebril?, aceitando dieta pastosa. Cuidadora quer transferência.`
          : `Piora da função renal (Cr ${pick(sev, "", "2,0", "3,1")}), hipernatremia, ${pick(sev, "", "confusão > basal", "responde só a estímulo verbal")}. Diurese reduzida. Familia deseja medidas plenas? (nao esclarecido - discutir).`],
      ],
      admittedHoursAgo: 38,
    }),
  },
];

const AUTHORS = ["Dr. R. Mendes", "Dra. C. Albuquerque", "Dr. P. Siqueira", "Dra. L. Navarro", "Dr. T. Oliveira"];

export async function seed() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local");
  const db = createClient(url, key, { auth: { persistSession: false } });

  console.log("Limpando dados anteriores…");
  await db.from("request_events").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await db.from("transfer_requests").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await db.from("patients").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  await db.from("hospitals").delete().neq("id", "00000000-0000-0000-0000-000000000000");

  const { data: hospitals, error: hErr } = await db.from("hospitals").insert(HOSPITALS.map((h) => ({ ...h, specialties: [...h.specialties] }))).select();
  if (hErr) throw hErr;
  const origins = hospitals!.filter((h) => h.kind === "solicitante");

  const rows = [];
  let idx = 0;
  for (const sc of SCENARIOS) {
    for (const sev of [0, 1, 2] as Sev[]) {
      const sex = faker.helpers.arrayElement(["male", "female"] as const);
      const age = faker.number.int({ min: sc.ageRange[0], max: sc.ageRange[1] });
      const first = faker.person.firstName(sex);
      const last = `${faker.person.lastName()} ${faker.person.lastName()}`;
      const name = `${first} ${last}`;
      const built = sc.build(sev, { name, age, sex });

      // Lacunas plantadas (determinísticas pelo índice)
      const dropGaso = idx % 4 === 1;
      const dropEcg = idx % 6 === 3;
      const staleVitals = idx % 5 === 2;

      const tOld = hoursAgo(staleVitals ? 26 : 12);
      const tNew = hoursAgo(staleVitals ? 14 : faker.number.float({ min: 0.5, max: 2, fractionDigits: 1 }));
      const admit = hoursAgo(built.admittedHoursAgo);

      const patient: FhirPatient = {
        resourceType: "Patient",
        id: `pt-${idx + 1}`,
        identifier: [{ system: "leitoja:prontuario-ficticio", value: String(100000 + idx * 137) }],
        name: [{ text: name }],
        gender: sex,
        birthDate: new Date(new Date().getFullYear() - age, faker.number.int({ min: 0, max: 11 }), faker.number.int({ min: 1, max: 28 }))
          .toISOString()
          .slice(0, 10),
      };

      const conditions: FhirCondition[] = [
        { resourceType: "Condition", id: "cond-1", code: { text: built.main }, clinicalStatus: "active", category: "diagnostico-principal", onsetDateTime: admit },
        ...built.comorbidities.map((c, i) => ({
          resourceType: "Condition" as const,
          id: `cond-${i + 2}`,
          code: { text: c },
          clinicalStatus: "active" as const,
          category: "comorbidade" as const,
        })),
      ];

      const exams = built.exams.filter((e) => !(dropGaso && e.tag === "gaso") && !(dropEcg && e.tag === "ecg"));
      const observations: FhirObservation[] = [
        ...vitalObs("sv1", tOld, built.vitalsOld),
        ...vitalObs("sv2", tNew, built.vitalsNew),
        ...exams.map((e, i) => ({
          resourceType: "Observation" as const,
          id: `ex-${i + 1}`,
          category: e.category,
          code: { text: e.text },
          effectiveDateTime: hoursAgo(e.hoursAgo),
          ...(e.value !== undefined ? { valueQuantity: { value: e.value, unit: e.unit ?? "" } } : {}),
          ...(e.valueString ? { valueString: e.valueString } : {}),
        })),
      ];

      const medications: FhirMedicationStatement[] = built.meds.map(([m, d], i) => ({
        resourceType: "MedicationStatement",
        id: `med-${i + 1}`,
        medication: { text: m },
        dosage: d,
        status: "active",
        effectiveDateTime: admit,
      }));

      const notes: ClinicalNote[] = built
        .notes({ old: fmtHora(tOld), new: fmtHora(tNew), admit: fmtHora(admit) })
        .map(([h, text], i) => ({ id: `evo-${i + 1}`, author: AUTHORS[(idx + i) % AUTHORS.length], datetime: hoursAgo(h), text }));

      rows.push({
        hospital_id: origins[idx % origins.length].id,
        bed_label: `${faker.helpers.arrayElement(["Enf", "PS", "Obs"])} ${faker.number.int({ min: 1, max: 24 })}${faker.helpers.arrayElement(["A", "B", ""])}`,
        admitted_at: admit,
        patient,
        conditions,
        observations,
        medications,
        notes,
      });
      idx++;
    }
  }

  const { error: pErr } = await db.from("patients").insert(rows);
  if (pErr) throw pErr;
  console.log(`✔ ${hospitals!.length} hospitais e ${rows.length} pacientes fictícios inseridos.`);

  await upsertDemoUsers(db);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  seed().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
