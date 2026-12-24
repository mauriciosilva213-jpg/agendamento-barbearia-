-- Histórico e controle de idempotência de repasses automáticos de comissão via Pix (Asaas)

create table if not exists public.repasses_pix (
  id text primary key,
  barbearia_id text not null references public.barbearias(id) on delete cascade,
  profissional_id text not null,
  profissional_nome text not null,
  chave_pix text not null,
  valor numeric(10,2) not null check (valor > 0),
  periodo_inicio text not null,
  periodo_fim text not null,
  idempotency_key text not null unique,
  provedor text not null default 'asaas',
  provedor_transfer_id text,
  status text not null default 'pendente',
  comprovante_url text,
  erro_mensagem text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint repasses_pix_status_valido check (
    status in ('pendente', 'processando', 'pago', 'erro', 'cancelado')
  )
);

create index if not exists idx_repasses_pix_barbearia_criado
  on public.repasses_pix (barbearia_id, criado_em desc);

create index if not exists idx_repasses_pix_provedor_transfer
  on public.repasses_pix (provedor_transfer_id)
  where provedor_transfer_id is not null;

alter table public.repasses_pix enable row level security;

grant select, insert, update, delete on table public.repasses_pix to service_role;
