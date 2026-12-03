-- Arquitetura multiempresa BarberGold (ARQUIVO LOCAL - NÃO APLICAR SEM REVISÃO E BACKUP).
-- Preserva todos os registros existentes vinculados à barbearia padrão 'joao-guilherme'.
-- Referência: docs/multiempresa-plano.md

begin;

-- ---------------------------------------------------------------------------
-- 1. Tabela de estabelecimentos (tenants)
-- ---------------------------------------------------------------------------

create table if not exists public.barbearias (
  id text primary key,
  slug text not null unique,
  nome text not null,
  subtitulo text not null,
  logo_url text,
  ficticia boolean not null default false,
  notificacoes_ativas boolean not null default true,
  ativa boolean not null default true,
  criado_em timestamptz not null default now(),
  constraint barbearias_id_formato check (id ~ '^[a-z0-9-]+$'),
  constraint barbearias_slug_formato check (slug ~ '^[a-z0-9-]+$'),
  constraint barbearias_nome_preenchido check (char_length(btrim(nome)) > 0),
  constraint barbearias_subtitulo_preenchido check (char_length(btrim(subtitulo)) > 0),
  constraint barbearias_ficticia_sem_notificacao
    check (not (ficticia = true and notificacoes_ativas = true))
);

-- Estabelecimento original preservado com identidade visual intacta
insert into public.barbearias (
  id,
  slug,
  nome,
  subtitulo,
  logo_url,
  ficticia,
  notificacoes_ativas,
  ativa
)
values (
  'joao-guilherme',
  'joao-guilherme',
  'João Guilherme Barbearia',
  'João Guilherme · Barbearia',
  '/logo-jg-barbearia.png',
  false,
  true,
  true
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Vínculo explícito de todas as tabelas de negócio com barbearia_id
-- Todos os registros existentes herdam 'joao-guilherme' via DEFAULT.
-- ---------------------------------------------------------------------------

alter table public.servicos
  add column if not exists barbearia_id text not null default 'joao-guilherme'
  references public.barbearias (id);

alter table public.profissionais
  add column if not exists barbearia_id text not null default 'joao-guilherme'
  references public.barbearias (id);

alter table public.agendamentos
  add column if not exists barbearia_id text not null default 'joao-guilherme'
  references public.barbearias (id);

alter table public.configuracao
  add column if not exists barbearia_id text not null default 'joao-guilherme'
  references public.barbearias (id);

alter table public.expediente
  add column if not exists barbearia_id text not null default 'joao-guilherme'
  references public.barbearias (id);

-- ---------------------------------------------------------------------------
-- 3. Ajuste de chaves primárias e integridade relacional por barbearia
-- ---------------------------------------------------------------------------

alter table public.agendamentos drop constraint if exists agendamentos_servico_id_fkey;
alter table public.agendamentos drop constraint if exists agendamentos_profissional_id_fkey;

alter table public.servicos drop constraint if exists servicos_pkey;
alter table public.servicos add primary key (barbearia_id, id);

alter table public.profissionais drop constraint if exists profissionais_pkey;
alter table public.profissionais add primary key (barbearia_id, id);

alter table public.configuracao drop constraint if exists configuracao_linha_unica;
alter table public.configuracao drop constraint if exists configuracao_pkey;
alter table public.configuracao add primary key (barbearia_id);
alter table public.configuracao drop column if exists id;

-- Senha compartilhada em texto simples depreciada em favor de usuarios_admin
alter table public.configuracao drop constraint if exists configuracao_senha_preenchida;
alter table public.configuracao alter column senha_admin drop not null;
alter table public.configuracao alter column senha_admin drop default;

alter table public.expediente drop constraint if exists expediente_pkey;
alter table public.expediente add primary key (barbearia_id, dia);

-- Garante que um agendamento só referencia serviço e profissional do mesmo tenant
alter table public.agendamentos
  add constraint agendamentos_servico_mesma_barbearia_fkey
  foreign key (barbearia_id, servico_id)
  references public.servicos (barbearia_id, id);

alter table public.agendamentos
  add constraint agendamentos_profissional_mesma_barbearia_fkey
  foreign key (barbearia_id, profissional_id)
  references public.profissionais (barbearia_id, id);

-- ---------------------------------------------------------------------------
-- 4. Regra de conflito de horários e índices escopados por barbearia
-- ---------------------------------------------------------------------------

alter table public.agendamentos drop constraint if exists agendamentos_sem_sobreposicao;

alter table public.agendamentos
  add constraint agendamentos_sem_sobreposicao
  exclude using gist (
    barbearia_id with =,
    profissional_id with =,
    tsrange(inicio_em, fim_em, '[)') with &&
  )
  where (status = 'Agendado');

drop index if exists public.agendamentos_telefone_idx;
drop index if exists public.agendamentos_profissional_data_idx;

create index if not exists servicos_barbearia_ordem_idx
  on public.servicos (barbearia_id, ordem, nome);

create index if not exists profissionais_barbearia_ordem_idx
  on public.profissionais (barbearia_id, ordem, nome);

create index if not exists agendamentos_barbearia_telefone_idx
  on public.agendamentos (barbearia_id, telefone);

create index if not exists agendamentos_barbearia_profissional_data_idx
  on public.agendamentos (barbearia_id, profissional_id, data)
  where status = 'Agendado';

create index if not exists agendamentos_barbearia_data_idx
  on public.agendamentos (barbearia_id, data);

-- ---------------------------------------------------------------------------
-- 5. Controle de concorrência para lembretes WhatsApp por barbearia
-- ---------------------------------------------------------------------------

alter table public.agendamentos
  add column if not exists lembrete_lock_em timestamptz;

drop index if exists public.agendamentos_lembrete_pendente_idx;

create index if not exists agendamentos_lembrete_barbearia_idx
  on public.agendamentos (barbearia_id, status, data)
  where lembrete_enviado_em is null;

create or replace function public.reivindicar_lembretes_pendentes(
  p_barbearia_id text,
  p_inicio_min timestamp without time zone,
  p_inicio_max timestamp without time zone,
  p_lock_minutos integer default 15
)
returns table (
  id uuid,
  barbearia_id text,
  cliente_nome text,
  telefone text,
  servico_id text,
  profissional_id text,
  data date,
  horario time,
  duracao_minutos integer,
  observacoes text,
  status agendamento_status,
  criado_em timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Garante que barbearias inativas, fictícias ou sem notificações nunca sejam reivindicadas
  if not exists (
    select 1
    from public.barbearias b
    where b.id = p_barbearia_id
      and b.ativa = true
      and b.ficticia = false
      and b.notificacoes_ativas = true
  ) then
    return;
  end if;

  return query
  with selecionados as (
    select a.id
    from public.agendamentos a
    where a.barbearia_id = p_barbearia_id
      and a.status = 'Agendado'
      and a.lembrete_enviado_em is null
      and (
        a.lembrete_lock_em is null
        or a.lembrete_lock_em < now() - make_interval(mins => greatest(1, p_lock_minutos))
      )
      and a.inicio_em > p_inicio_min
      and a.inicio_em <= p_inicio_max
    order by a.inicio_em asc
    for update skip locked
  )
  update public.agendamentos a
  set lembrete_lock_em = now()
  from selecionados s
  where a.id = s.id
  returning
    a.id,
    a.barbearia_id,
    a.cliente_nome,
    a.telefone,
    a.servico_id,
    a.profissional_id,
    a.data,
    a.horario,
    a.duracao_minutos,
    a.observacoes,
    a.status,
    a.criado_em;
end;
$$;

revoke all on function public.reivindicar_lembretes_pendentes(text, timestamp without time zone, timestamp without time zone, integer) from public, anon, authenticated;
grant execute on function public.reivindicar_lembretes_pendentes(text, timestamp without time zone, timestamp without time zone, integer) to service_role;

-- ---------------------------------------------------------------------------
-- 6. Usuários administrativos individuais por barbearia
-- ---------------------------------------------------------------------------

create table if not exists public.usuarios_admin (
  id uuid primary key default gen_random_uuid(),
  barbearia_id text not null references public.barbearias (id),
  email text not null,
  nome text not null,
  senha_hash text not null,
  papel text not null default 'dono',
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  constraint usuarios_admin_papel_valido check (papel in ('dono', 'gerente')),
  constraint usuarios_admin_email_preenchido check (char_length(btrim(email)) > 3),
  constraint usuarios_admin_nome_preenchido check (char_length(btrim(nome)) > 0),
  constraint usuarios_admin_hash_preenchido check (char_length(btrim(senha_hash)) > 20)
);

create unique index if not exists usuarios_admin_barbearia_email_uniq
  on public.usuarios_admin (barbearia_id, lower(btrim(email)));

create index if not exists usuarios_admin_barbearia_idx
  on public.usuarios_admin (barbearia_id);

-- ---------------------------------------------------------------------------
-- 7. Endurecimento de RLS e permissões
-- O app acessa o Supabase exclusivamente no servidor via service_role.
-- Revogamos leitura direta de anon/authenticated para evitar exposição cruzada.
-- ---------------------------------------------------------------------------

alter table public.barbearias enable row level security;
alter table public.usuarios_admin enable row level security;

drop policy if exists servicos_leitura_ativos on public.servicos;
drop policy if exists profissionais_leitura_ativos on public.profissionais;
drop policy if exists expediente_leitura on public.expediente;

revoke all on table public.barbearias from anon, authenticated;
revoke all on table public.usuarios_admin from anon, authenticated;
revoke all on table public.servicos from anon, authenticated;
revoke all on table public.profissionais from anon, authenticated;
revoke all on table public.expediente from anon, authenticated;
revoke all on table public.agendamentos from anon, authenticated;
revoke all on table public.configuracao from anon, authenticated;

grant select, insert, update, delete on table public.barbearias to service_role;
grant select, insert, update, delete on table public.usuarios_admin to service_role;

commit;
