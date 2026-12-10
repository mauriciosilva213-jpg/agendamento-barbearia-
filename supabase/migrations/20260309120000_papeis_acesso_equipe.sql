-- Papéis de acesso: Gestor (dono), Gerente, Recepção e Profissional.
-- profissional_id vincula o login ao profissional do catálogo (agenda filtrada).

alter table public.usuarios_admin
  drop constraint if exists usuarios_admin_papel_valido;

alter table public.usuarios_admin
  add constraint usuarios_admin_papel_valido
  check (papel in ('dono', 'gerente', 'recepcao', 'profissional'));

-- Sem FK composta: profissionais usa PK (barbearia_id, id).
alter table public.usuarios_admin
  add column if not exists profissional_id text;

create index if not exists usuarios_admin_profissional_idx
  on public.usuarios_admin (barbearia_id, profissional_id)
  where profissional_id is not null;
