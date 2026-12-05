-- Convites automáticos de retorno (ex.: a cada 15 dias) via WhatsApp
create table if not exists public.convites_retorno_cliente (
  barbearia_id text not null references public.barbearias (id) on delete cascade,
  telefone text not null,
  cliente_nome text not null default '',
  ultimo_servico text,
  ultima_visita_data date,
  ultimo_envio_em timestamptz,
  resposta text,
  respondido_em timestamptz,
  opt_out boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint convites_retorno_cliente_pk primary key (barbearia_id, telefone),
  constraint convites_retorno_resposta_valida check (
    resposta is null or resposta in ('1', '2')
  )
);

create index if not exists convites_retorno_telefone_idx
  on public.convites_retorno_cliente (telefone);

create index if not exists convites_retorno_envio_idx
  on public.convites_retorno_cliente (barbearia_id, ultimo_envio_em);

grant select, insert, update, delete on table public.convites_retorno_cliente to service_role;
