-- Contatos que pediram para não receber comunicados da BarberGold (descadastro).
-- contato: e-mail em minúsculas ou telefone normalizado (últimos 11 dígitos).
create table if not exists public.comunicados_descadastro (
  contato text primary key,
  tipo text not null,
  criado_em timestamptz not null default now(),
  constraint comunicados_descadastro_tipo_valido check (tipo in ('email', 'telefone')),
  constraint comunicados_descadastro_contato_preenchido check (char_length(btrim(contato)) > 0)
);

alter table public.comunicados_descadastro enable row level security;

grant select, insert, update, delete on table public.comunicados_descadastro to service_role;
