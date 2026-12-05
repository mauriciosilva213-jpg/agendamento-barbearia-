begin;

create table if not exists public.configuracao_inicial (
  barbearia_id text primary key references public.barbearias (id) on delete cascade,
  etapa_atual smallint not null default 1
    check (etapa_atual >= 1 and etapa_atual <= 4),
  concluida boolean not null default false,
  tipo_negocio text,
  nome_negocio text,
  tamanho_equipe text,
  objetivos text[] not null default '{}'::text[],
  atualizado_em timestamptz not null default now(),
  criado_em timestamptz not null default now()
);

create index if not exists configuracao_inicial_concluida_idx
  on public.configuracao_inicial (concluida);


-- Barbearias já existentes pulam o wizard; novas contas entram sem registro (pendente).
insert into public.configuracao_inicial (barbearia_id, etapa_atual, concluida)
select b.id, 4, true
from public.barbearias b
on conflict (barbearia_id) do nothing;

commit;
