-- Projetos Supabase novos não concedem acesso automático às tabelas criadas via SQL.
-- Servidor (secret key / service_role): leitura e escrita. Navegador (publishable / anon): só leitura.
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;
