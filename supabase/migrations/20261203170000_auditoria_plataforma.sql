-- Auditoria das ações executadas pelo administrador da plataforma BarberGold.
-- Nunca armazena senhas, hashes ou chaves secretas.
-- Acesso restrito ao servidor (service_role); sem leitura/escrita pública.

create table if not exists public.auditoria_plataforma (
  id uuid primary key default gen_random_uuid(),
  ator text not null,
  acao text not null,
  barbearia_id text not null references public.barbearias (id) on delete restrict,
  detalhes text not null default '',
  criado_em timestamptz not null default now()
);

create index if not exists idx_auditoria_plataforma_criado_em
  on public.auditoria_plataforma (criado_em desc);

create index if not exists idx_auditoria_plataforma_barbearia
  on public.auditoria_plataforma (barbearia_id, criado_em desc);

alter table public.auditoria_plataforma enable row level security;

revoke all on table public.auditoria_plataforma from anon, authenticated;
grant select, insert on table public.auditoria_plataforma to service_role;
