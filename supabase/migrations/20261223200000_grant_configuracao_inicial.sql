-- A migration original de configuracao_inicial não concedia acesso ao service_role.
grant select, insert, update, delete on table public.configuracao_inicial to service_role;
