begin;

alter table public.configuracao_inicial
  add column if not exists servicos jsonb not null default '[]'::jsonb;

alter table public.configuracao_inicial
  add column if not exists expediente jsonb;

commit;
