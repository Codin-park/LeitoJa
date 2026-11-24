-- LeitoJá — separação real entre Hospital Solicitante e Central de Regulação.
-- O perfil fica no app_metadata do usuário do Supabase Auth (só o servidor consegue alterar):
--   { "role": "solicitante", "hospital_id": "<uuid>" }  ou  { "role": "central" }

create or replace function public.app_role() returns text
language sql stable as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '')
$$;

create or replace function public.app_hospital() returns uuid
language sql stable as $$
  select nullif(auth.jwt() -> 'app_metadata' ->> 'hospital_id', '')::uuid
$$;

-- Fim da leitura pública
drop policy if exists "leitura publica" on hospitals;
drop policy if exists "leitura publica" on patients;
drop policy if exists "leitura publica" on transfer_requests;
drop policy if exists "leitura publica" on request_events;
revoke select on hospitals, patients, transfer_requests, request_events from anon;
grant select on hospitals, patients, transfer_requests, request_events to authenticated;
grant execute on function public.app_role(), public.app_hospital() to authenticated;

-- Hospitais: qualquer usuário logado (para nomes e lista de destino)
create policy "logado le hospitais" on hospitals
  for select to authenticated using (app_role() in ('solicitante', 'central'));

-- Pacientes: solicitante só os do próprio hospital; central todos (para ver as fontes do pedido)
create policy "pacientes por perfil" on patients
  for select to authenticated
  using (app_role() = 'central' or (app_role() = 'solicitante' and hospital_id = app_hospital()));

-- Pedidos: solicitante só os do próprio hospital; central só os já enviados (nunca rascunhos)
create policy "pedidos por perfil" on transfer_requests
  for select to authenticated
  using (
    (app_role() = 'central' and status <> 'rascunho')
    or (app_role() = 'solicitante' and origin_hospital_id = app_hospital())
  );

-- Eventos: visíveis se o pedido for visível
create policy "eventos por perfil" on request_events
  for select to authenticated
  using (exists (select 1 from transfer_requests r where r.id = request_id));
