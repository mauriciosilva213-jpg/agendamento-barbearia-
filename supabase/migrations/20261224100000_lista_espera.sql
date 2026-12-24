-- Lista de espera para horários lotados por barbearia, serviço, profissional e data.
create table if not exists public.lista_espera (
  id text primary key,
  barbearia_id text not null references public.barbearias(id) on delete cascade,
  servico_id text not null,
  profissional_id text not null,
  data text not null,
  periodo text not null default 'qualquer',
  cliente_nome text not null,
  telefone text not null,
  email text,
  observacoes text,
  status text not null default 'aguardando',
  criado_em timestamptz not null default now(),
  avisado_em timestamptz,
  constraint lista_espera_periodo_valido check (periodo in ('manha', 'tarde', 'noite', 'qualquer')),
  constraint lista_espera_status_valido check (status in ('aguardando', 'avisado', 'agendado', 'cancelado')),
  constraint lista_espera_nome_preenchido check (char_length(btrim(cliente_nome)) > 0),
  constraint lista_espera_telefone_preenchido check (char_length(btrim(telefone)) > 0)
);

create index if not exists idx_lista_espera_barbearia_data_status
  on public.lista_espera (barbearia_id, data, status);

alter table public.lista_espera enable row level security;

grant select, insert, update, delete on table public.lista_espera to service_role;
