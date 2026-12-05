begin;

alter table public.solicitacoes_cadastro
  add column if not exists email_confirmado boolean not null default false;

alter table public.solicitacoes_cadastro
  add column if not exists email_confirmado_em timestamptz;

commit;
