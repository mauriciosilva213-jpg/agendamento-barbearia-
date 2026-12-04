-- Solicitações de cadastro de novas barbearias (ARQUIVO LOCAL - NÃO APLICAR SEM REVISÃO E BACKUP).
-- Armazena exclusivamente pedidos com status inicial "pendente_aprovacao" e pagamento_confirmado = false.
-- O cadastro só será validado na plataforma após a confirmação do pagamento pelo administrador da plataforma.
-- Nunca cria barbearia ativa, usuário administrador ativo, senha ou notificações WhatsApp automaticamente.
-- Acesso restrito ao servidor (service_role); sem leitura ou escrita pública direta.

begin;

create table if not exists public.solicitacoes_cadastro (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'pendente_aprovacao'
    check (status in ('pendente_aprovacao', 'aprovada', 'rejeitada')),
  pagamento_confirmado boolean not null default false,
  pagamento_confirmado_em timestamptz,
  pagamento_confirmado_por text,
  nome_responsavel text not null,
  telefone text not null,
  email text not null,
  nome_negocio text not null,
  slug_sugerido text not null,
  plano_interesse text,
  cupom_informado text,
  termos_aceitos boolean not null default false,
  termos_pendentes_publicacao boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint chk_aprovacao_exige_pagamento
    check (status <> 'aprovada' or pagamento_confirmado = true)
);

create unique index if not exists uq_solicitacoes_cadastro_email_ativo
  on public.solicitacoes_cadastro (lower(email))
  where status <> 'rejeitada';

create unique index if not exists uq_solicitacoes_cadastro_telefone_ativo
  on public.solicitacoes_cadastro (telefone)
  where status <> 'rejeitada';

create unique index if not exists uq_solicitacoes_cadastro_nome_ativo
  on public.solicitacoes_cadastro (lower(nome_negocio))
  where status <> 'rejeitada';

create unique index if not exists uq_solicitacoes_cadastro_slug_ativo
  on public.solicitacoes_cadastro (lower(slug_sugerido))
  where status <> 'rejeitada';

create index if not exists idx_solicitacoes_cadastro_status_criado_em
  on public.solicitacoes_cadastro (status, criado_em desc);

alter table public.solicitacoes_cadastro enable row level security;

revoke all on table public.solicitacoes_cadastro from public, anon, authenticated;
grant select, insert, update on table public.solicitacoes_cadastro to service_role;

notify pgrst, 'reload schema';

commit;
