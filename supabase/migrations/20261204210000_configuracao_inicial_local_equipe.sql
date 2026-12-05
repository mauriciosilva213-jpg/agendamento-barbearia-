begin;

alter table public.configuracao_inicial
  add column if not exists whatsapp_clientes text;

alter table public.configuracao_inicial
  add column if not exists endereco text;

alter table public.configuracao_inicial
  add column if not exists dono_atende boolean not null default true;

alter table public.configuracao_inicial
  add column if not exists equipe jsonb not null default '[]'::jsonb;

commit;
