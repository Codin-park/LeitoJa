-- LeitoJá — schema inicial (dados 100% sintéticos)

create extension if not exists "pgcrypto";

create table hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  kind text not null check (kind in ('solicitante', 'destino')),
  specialties text[] not null default '{}'
);

create table patients (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid not null references hospitals(id) on delete cascade,
  bed_label text not null,
  admitted_at timestamptz not null,
  patient jsonb not null,        -- FHIR Patient
  conditions jsonb not null default '[]',   -- FHIR Condition[]
  observations jsonb not null default '[]', -- FHIR Observation[] (sinais vitais + exames)
  medications jsonb not null default '[]',  -- FHIR MedicationStatement[]
  notes jsonb not null default '[]',        -- evoluções [{id, author, datetime, text}]
  created_at timestamptz not null default now()
);

create table transfer_requests (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  origin_hospital_id uuid not null references hospitals(id),
  status text not null default 'rascunho'
    check (status in ('rascunho', 'enviado', 'complemento_solicitado', 'aprovado', 'negado')),
  reason text,
  specialty text,
  bed_type text,
  summary_claims jsonb not null default '[]',
  vitals_snapshot jsonb not null default '{}',
  relevant_exams jsonb not null default '[]',
  news2_score int,
  news2_breakdown jsonb,
  news2_band text check (news2_band in ('baixo', 'medio', 'alto')),
  priority text check (priority in ('P1', 'P2', 'P3', 'P4')),
  pending_items jsonb not null default '[]',
  short_summary jsonb not null default '[]', -- até 5 linhas p/ o card da central [{text, source_id, quote}]
  reason_source jsonb,                       -- {source_id, quote} do motivo
  priority_rationale text,
  ai_model text,
  ai_raw jsonb,
  destination_hospital_id uuid references hospitals(id),
  denial_reason_code text,
  denial_reason_text text,
  sent_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index transfer_requests_status_idx on transfer_requests(status);
create index transfer_requests_patient_idx on transfer_requests(patient_id);

create table request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references transfer_requests(id) on delete cascade,
  type text not null check (type in (
    'criado', 'enviado', 'complemento_pedido', 'complemento_respondido',
    'aprovado', 'negado'
  )),
  actor text not null check (actor in ('solicitante', 'central')),
  message text,
  created_at timestamptz not null default now()
);

create index request_events_request_idx on request_events(request_id);

create or replace function touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger transfer_requests_touch
  before update on transfer_requests
  for each row execute function touch_updated_at();

-- Sem autenticação real: leitura aberta (anon) para a UI e o Realtime.
-- Escritas só pelo servidor (service role), que ignora RLS.
alter table hospitals enable row level security;
alter table patients enable row level security;
alter table transfer_requests enable row level security;
alter table request_events enable row level security;

create policy "leitura publica" on hospitals for select using (true);
create policy "leitura publica" on patients for select using (true);
create policy "leitura publica" on transfer_requests for select using (true);
create policy "leitura publica" on request_events for select using (true);

alter publication supabase_realtime add table transfer_requests, request_events;
