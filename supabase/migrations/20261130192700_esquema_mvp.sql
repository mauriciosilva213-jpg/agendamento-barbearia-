-- MVP de agendamento da barbearia (PRD v1.1, seções 11 a 13 e 18).
-- Ainda não há projeto Supabase ligado. Este arquivo roda com `supabase db push`
-- depois do link. A aplicação continua no LocalStorage até a camada de storage
-- passar a usar estas tabelas.

create extension if not exists btree_gist;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------

create type agendamento_status as enum ('Agendado', 'Cancelado', 'Concluído');

create type dia_semana as enum (
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
  'domingo'
);

-- ---------------------------------------------------------------------------
-- Serviços e profissionais
-- Identificadores de texto para bater com os IDs estáveis da seção 18.
-- Não há DELETE: a retirada da oferta é inativação (RF07, RF08).
-- ---------------------------------------------------------------------------

create table servicos (
  id text primary key,
  nome text not null,
  duracao_minutos integer not null,
  preco numeric(10, 2) not null,
  ativo boolean not null default true,
  constraint servicos_nome_preenchido check (char_length(btrim(nome)) > 0),
  constraint servicos_duracao_positiva check (duracao_minutos > 0),
  constraint servicos_preco_nao_negativo check (preco >= 0)
);

create table profissionais (
  id text primary key,
  nome text not null,
  ativo boolean not null default true,
  constraint profissionais_nome_preenchido check (char_length(btrim(nome)) > 0)
);

create or replace function impedir_exclusao_catalogo()
returns trigger
language plpgsql
as $$
begin
  raise exception
    'Serviço e profissional não são excluídos. Inative o registro.';
end;
$$;

create trigger servicos_sem_exclusao
  before delete on servicos
  for each row
  execute function impedir_exclusao_catalogo();

create trigger profissionais_sem_exclusao
  before delete on profissionais
  for each row
  execute function impedir_exclusao_catalogo();

-- ---------------------------------------------------------------------------
-- Configuração única e expediente (barbershop_settings)
-- A senha do protótipo fica nesta tabela, valor inicial 1234.
-- Não há usuário no Supabase Auth: a tela confere essa senha e o banco
-- não abre sessão por e-mail.
-- intervalo_minutos permanece 30 neste MVP.
-- ---------------------------------------------------------------------------

create table configuracao (
  id smallint primary key default 1,
  senha_admin text not null default '1234',
  intervalo_minutos smallint not null default 30,
  constraint configuracao_linha_unica check (id = 1),
  constraint configuracao_intervalo_mvp check (intervalo_minutos = 30),
  constraint configuracao_senha_preenchida check (char_length(btrim(senha_admin)) > 0)
);

create table expediente (
  dia dia_semana primary key,
  aberto boolean not null,
  inicio time,
  fim time,
  constraint expediente_intervalo_valido check (
    aberto = false
    or (
      inicio is not null
      and fim is not null
      and inicio < fim
    )
  )
);

-- ---------------------------------------------------------------------------
-- Agendamentos
-- duracao_minutos é a foto da duração no momento da reserva.
-- inicio_em e fim_em derivam de data, horário e duração.
-- Só status Agendado ocupa o profissional. A restrição de exclusão libera
-- o horário quando o status deixa de ser Agendado.
-- Horário passado continua regra da aplicação: o relógio é o do navegador.
-- ---------------------------------------------------------------------------

create table agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_nome text not null,
  telefone text not null,
  servico_id text not null references servicos (id),
  profissional_id text not null references profissionais (id),
  data date not null,
  horario time not null,
  duracao_minutos integer not null,
  observacoes text,
  status agendamento_status not null default 'Agendado',
  criado_em timestamptz not null default now(),
  inicio_em timestamp without time zone
    generated always as (data + horario) stored,
  fim_em timestamp without time zone
    generated always as (
      (data + horario) + make_interval(mins => duracao_minutos)
    ) stored,
  constraint agendamentos_nome_preenchido check (char_length(btrim(cliente_nome)) > 0),
  constraint agendamentos_telefone_digitos check (telefone ~ '^[0-9]{10,11}$'),
  constraint agendamentos_duracao_positiva check (duracao_minutos > 0)
);

create index agendamentos_telefone_idx on agendamentos (telefone);

create index agendamentos_profissional_data_idx
  on agendamentos (profissional_id, data)
  where status = 'Agendado';

alter table agendamentos
  add constraint agendamentos_sem_sobreposicao
  exclude using gist (
    profissional_id with =,
    tsrange(inicio_em, fim_em, '[)') with &&
  )
  where (status = 'Agendado');

create or replace function validar_transicao_status()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' and new.status <> 'Agendado' then
    raise exception 'Todo agendamento novo nasce Agendado.';
  end if;

  if tg_op = 'UPDATE' and old.status is distinct from new.status then
    if old.status <> 'Agendado' then
      raise exception 'Cancelado e Concluído não mudam de status.';
    end if;

    if new.status not in ('Cancelado', 'Concluído') then
      raise exception 'A transição permitida é Agendado para Cancelado ou Concluído.';
    end if;
  end if;

  return new;
end;
$$;

create trigger agendamentos_status
  before insert or update on agendamentos
  for each row
  execute function validar_transicao_status();

-- ---------------------------------------------------------------------------
-- Dados de demonstração (seção 18). A agenda começa vazia.
-- ---------------------------------------------------------------------------

insert into servicos (id, nome, duracao_minutos, preco, ativo) values
  ('svc-corte-masculino', 'Corte Masculino', 30, 45, true),
  ('svc-barba', 'Barba', 30, 30, true),
  ('svc-corte-barba', 'Corte + Barba', 60, 70, true),
  ('svc-sobrancelha', 'Sobrancelha', 30, 20, true),
  ('svc-pigmentacao', 'Pigmentação', 30, 50, true);

insert into profissionais (id, nome, ativo) values
  ('pro-joao', 'João', true),
  ('pro-carlos', 'Carlos', true),
  ('pro-pedro', 'Pedro', true);

insert into configuracao (id, senha_admin, intervalo_minutos)
values (1, '1234', 30);

insert into expediente (dia, aberto, inicio, fim) values
  ('segunda', true, '09:00', '19:00'),
  ('terca', true, '09:00', '19:00'),
  ('quarta', true, '09:00', '19:00'),
  ('quinta', true, '09:00', '19:00'),
  ('sexta', true, '09:00', '19:00'),
  ('sabado', true, '08:00', '17:00'),
  ('domingo', false, null, null);

-- ---------------------------------------------------------------------------
-- Acesso
-- anon e authenticated só leem o catálogo ativo e o expediente.
-- Agendamento, senha e cadastro passam pela service_role no servidor,
-- que ignora RLS. configuracao não tem policy de leitura.
-- ---------------------------------------------------------------------------

alter table servicos enable row level security;
alter table profissionais enable row level security;
alter table agendamentos enable row level security;
alter table expediente enable row level security;
alter table configuracao enable row level security;

revoke all on table servicos from anon, authenticated;
revoke all on table profissionais from anon, authenticated;
revoke all on table agendamentos from anon, authenticated;
revoke all on table expediente from anon, authenticated;
revoke all on table configuracao from anon, authenticated;

grant select on table servicos to anon, authenticated;
grant select on table profissionais to anon, authenticated;
grant select on table expediente to anon, authenticated;

create policy servicos_leitura_ativos
  on servicos
  for select
  to anon, authenticated
  using (ativo = true);

create policy profissionais_leitura_ativos
  on profissionais
  for select
  to anon, authenticated
  using (ativo = true);

create policy expediente_leitura
  on expediente
  for select
  to anon, authenticated
  using (true);
