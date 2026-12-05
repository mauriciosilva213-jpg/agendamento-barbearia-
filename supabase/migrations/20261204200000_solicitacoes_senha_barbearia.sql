begin;

alter table public.solicitacoes_cadastro
  add column if not exists senha_hash text;

alter table public.solicitacoes_cadastro
  add column if not exists barbearia_id text;

commit;
