-- Avaliações deixadas pelo cliente após atendimento concluído
create table if not exists public.avaliacoes_cliente (
  id text primary key,
  barbearia_id text not null references public.barbearias (id) on delete cascade,
  agendamento_id uuid references public.agendamentos (id) on delete set null,
  cliente_nome text not null,
  telefone text,
  profissional_id text not null,
  profissional_nome text not null,
  nota smallint not null,
  comentario text not null default '',
  data_atendimento date not null,
  criado_em timestamptz not null default now(),
  constraint avaliacoes_nota_valida check (nota between 1 and 5),
  constraint avaliacoes_cliente_nome_preenchido check (char_length(btrim(cliente_nome)) > 0),
  constraint avaliacoes_profissional_nome_preenchido check (char_length(btrim(profissional_nome)) > 0)
);

create unique index if not exists avaliacoes_agendamento_unico_idx
  on public.avaliacoes_cliente (barbearia_id, agendamento_id)
  where agendamento_id is not null;

create index if not exists avaliacoes_barbearia_data_idx
  on public.avaliacoes_cliente (barbearia_id, data_atendimento desc);

create index if not exists avaliacoes_profissional_idx
  on public.avaliacoes_cliente (barbearia_id, profissional_id);

grant select, insert, update, delete on table public.avaliacoes_cliente to service_role;
