# Plano técnico: ambiente multiempresa BarberGold

> **Status:** proposta aprovada conceitualmente. **Nada foi executado.** Nenhuma migration aplicada, nenhuma tabela alterada, nenhum dado inserido.

---

## 1. Diagnóstico do ambiente

- O projeto Supabase conectado ao `.env.local` foi identificado localmente, sem exibir chaves ou credenciais. A referência do projeto **não está registrada neste documento**.
- Não é possível afirmar pelo arquivo se o projeto é **produção** ou **desenvolvimento**. Esse ponto precisa ser confirmado pelo responsável antes de qualquer migration.
- Variáveis relevantes presentes no `.env.local`: URL pública do Supabase, chave anon, chave service_role (somente servidor), senha do banco (somente CLI), segredo de sessão administrativa (`ADMIN_SESSION_SECRET`).

**Regra:** nenhuma migration ou seed será aplicada no projeto conectado até a confirmação explícita de que o alvo é seguro (ou a criação de um projeto staging/demo separado, ou `supabase start` local).

---

## 2. Estado atual do esquema

- Tabelas: `servicos`, `profissionais`, `agendamentos`, `configuracao` (linha única, `check (id = 1)`), `expediente` (PK apenas em `dia`).
- Nenhuma tabela possui `barbearia_id`.
- `agendamentos` usa FKs simples para `servicos` e `profissionais`.
- Constraint `agendamentos_sem_sobreposicao` por `profissional_id` + intervalo.
- Autenticação administrativa: senha única em `configuracao.senha_admin` (texto puro), cookie HMAC em `lib/sessao-admin.ts` sem vínculo com barbearia.
- Lembretes WhatsApp: `services/lembretes.ts` percorre a agenda inteira e marca `lembrete_enviado_em`.

---

## 3. Requisitos

1. **Isolamento:** nenhum acesso cruzado a clientes, profissionais, serviços, agendamentos ou configuração entre barbearias.
2. **Integridade:** um agendamento não pode usar profissional ou serviço de outra barbearia (FK composta).
3. **Autenticação individual:** cada barbearia tem seus próprios usuários administrativos com senha em hash (`scrypt`), sem senha compartilhada.
4. **WhatsApp:** o cron ignora barbearias com `notificacoes_ativas = false` ou `ficticia = true`, inclusive para agendamentos novos de demonstração.
5. **Preservação:** todos os dados atuais da João Guilherme Barbearia ficam vinculados ao identificador `joao-guilherme`.
6. **Ambiente:** identificar o projeto antes de qualquer migration.
7. **Produção protegida:** nada é aplicado no banco de produção sem backup e aprovação.

---

## 4. Migration SQL proposta (não executada)

Arquivo previsto: `supabase/migrations/<timestamp>_multiempresa_barbearias.sql`

```sql
begin;

-- 1. Estabelecimentos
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
  constraint barbearias_ficticia_sem_notificacao
    check (not (ficticia = true and notificacoes_ativas = true))
);

-- 2. João Guilherme Barbearia (preservada)
insert into public.barbearias (id, slug, nome, subtitulo, logo_url, ficticia, notificacoes_ativas, ativa)
values (
  'joao-guilherme', 'joao-guilherme',
  'João Guilherme Barbearia', 'João Guilherme · Barbearia',
  '/logo-jg-barbearia.png', false, true, true
)
on conflict (id) do nothing;

-- 3. Vínculo com a barbearia padrão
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

-- 4. Chaves de configuracao e expediente por barbearia
alter table public.configuracao drop constraint if exists configuracao_linha_unica;
alter table public.configuracao drop constraint if exists configuracao_pkey;
alter table public.configuracao add primary key (barbearia_id);
alter table public.configuracao drop column if exists id;

alter table public.expediente drop constraint if exists expediente_pkey;
alter table public.expediente add primary key (barbearia_id, dia);

-- 5. Integridade relacional dentro do mesmo estabelecimento
alter table public.servicos
  add constraint servicos_barbearia_id_uniq unique (barbearia_id, id);
alter table public.profissionais
  add constraint profissionais_barbearia_id_uniq unique (barbearia_id, id);

alter table public.agendamentos drop constraint if exists agendamentos_servico_id_fkey;
alter table public.agendamentos drop constraint if exists agendamentos_profissional_id_fkey;

alter table public.agendamentos
  add constraint agendamentos_servico_mesma_barbearia_fkey
  foreign key (barbearia_id, servico_id)
  references public.servicos (barbearia_id, id);
alter table public.agendamentos
  add constraint agendamentos_profissional_mesma_barbearia_fkey
  foreign key (barbearia_id, profissional_id)
  references public.profissionais (barbearia_id, id);

-- 6. Sobreposição de horário por barbearia
alter table public.agendamentos drop constraint if exists agendamentos_sem_sobreposicao;
alter table public.agendamentos
  add constraint agendamentos_sem_sobreposicao
  exclude using gist (
    barbearia_id with =,
    profissional_id with =,
    tsrange(inicio_em, fim_em, '[)') with &&
  )
  where (status = 'Agendado');

create index if not exists servicos_barbearia_idx on public.servicos (barbearia_id, ordem, nome);
create index if not exists profissionais_barbearia_idx on public.profissionais (barbearia_id, ordem, nome);
create index if not exists agendamentos_barbearia_telefone_idx on public.agendamentos (barbearia_id, telefone);
create index if not exists agendamentos_barbearia_data_idx on public.agendamentos (barbearia_id, data);

-- 7. Usuários administrativos individuais
create table if not exists public.usuarios_admin (
  id uuid primary key default gen_random_uuid(),
  barbearia_id text not null references public.barbearias (id),
  email text not null unique,
  nome text not null,
  senha_hash text not null,
  papel text not null default 'dono',
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  constraint usuarios_admin_papel_valido check (papel in ('dono', 'gerente')),
  constraint usuarios_admin_email_preenchido check (char_length(btrim(email)) > 3)
);
create index if not exists usuarios_admin_barbearia_idx on public.usuarios_admin (barbearia_id);

-- 8. RLS e permissões
alter table public.barbearias enable row level security;
alter table public.usuarios_admin enable row level security;

revoke all on table public.barbearias from anon, authenticated;
revoke all on table public.usuarios_admin from anon, authenticated;
grant select on table public.barbearias to anon, authenticated;

create policy barbearias_leitura_ativas
  on public.barbearias for select to anon, authenticated
  using (ativa = true);

grant select, insert, update, delete on table public.barbearias to service_role;
grant select, insert, update, delete on table public.usuarios_admin to service_role;

commit;
```

**Observações de revisão antes de aplicar:**
- As policies e grants das tabelas existentes (`servicos`, `profissionais`, `expediente`) precisam ser revisadas junto com a nova coluna `barbearia_id`.
- A leitura pública de catálogo e expediente (`anon`) passa a precisar filtrar por barbearia. A tela pública hoje lê sem filtro: será necessário ajustar as consultas antes de liberar o escopo multiempresa.
- A remoção de `configuracao.id` e a troca de PK devem ser testadas em cópia do banco antes.

---

## 5. Backup

1. **Dump lógico antes de qualquer migration** (fora do Git, em pasta de backups ignorada):
   - Esquema: `supabase db dump --schema public -f backups/pre-multiempresa-schema.sql`
   - Dados: `supabase db dump --data-only --schema public -f backups/pre-multiempresa-data.sql`
2. **Backup nativo do provedor** (ponto de restauração do projeto) confirmado no painel antes de aplicar.
3. **Contagens de referência** de `servicos`, `profissionais`, `agendamentos`, `expediente` e `configuracao`, para comparar depois.
4. **Teste em cópia:** restaurar o dump em um projeto/instância separada e aplicar a migration ali primeiro.

---

## 6. Rollback

- **Erro durante a migration:** o bloco `begin ... commit` reverte tudo automaticamente.
- **Reversão após aplicada:**
  1. Remover os dados das barbearias fictícias (`ficticia = true`).
  2. Restaurar PKs originais (`configuracao(id = 1)`, `expediente(dia)`), FKs simples e a constraint de sobreposição original.
  3. Remover `usuarios_admin`, as colunas `barbearia_id` e a tabela `barbearias`.
  4. Alternativa mais segura: restaurar o dump `pre-multiempresa`.

---

## 7. Alterações no código (quando autorizado)

| Camada | Arquivos | Alteração |
|---|---|---|
| Tipos e repositório | `models/tipos.ts`, `storage/repositorio.ts`, `storage/supabase.ts`, `storage/local.ts` | Tipo `Barbearia`; `barbeariaId` em todos os métodos; filtro `barbearia_id` em todas as consultas. |
| Autenticação admin | `lib/senha.ts` (novo), `lib/sessao-admin.ts`, `services/admin.ts`, `components/painel-admin.tsx` | Hash `scrypt`; login por e-mail e senha; cookie HMAC com `barbeariaId.usuarioId.expiraEm`. |
| Serviços e ações | `services/agenda.ts`, `services/servicos.ts`, `services/profissionais.ts`, `app/acoes.ts` | Propagar `barbeariaId`; validar sessão da barbearia em toda ação administrativa. |
| WhatsApp | `services/lembretes.ts` | Processar só barbearias com `notificacoes_ativas = true` e `ficticia = false`; trava dupla antes do envio. |
| Rotas | `app/b/[slug]/*` (novo) | Rota `/` continua fixa em `joao-guilherme`; rotas por slug reutilizam os mesmos componentes. |
| Demo | `supabase/seeds/demo_multiempresa.sql` (novo), `public/demo/*` (novo) | Seed separado das migrations, com dados fictícios e logos provisórios identificados como demonstração. |

---

## 8. Plano de testes de isolamento

1. **Banco:**
   - Inserir agendamento em `romulo-barber` usando profissional ou serviço de `guilherme-barber` -> deve falhar (FK composta).
   - Marcar `notificacoes_ativas = true` em barbearia `ficticia = true` -> deve falhar (constraint).
   - Dois agendamentos no mesmo profissional e horário em barbearias diferentes -> o segundo deve ser aceito, pois cada barbearia tem seus próprios profissionais (conferir o caso real).
2. **Interface:**
   - Agendar em `/b/romulo-barber`; conferir que não aparece em `/`, `/b/guilherme-barber` e `/b/joaquim-barber`.
   - Consultar o mesmo telefone em duas barbearias; cada uma mostra só seus agendamentos.
3. **Autenticação:**
   - Sessão de admin de `romulo-barber` tentando agir em `joao-guilherme` -> `NAO_AUTORIZADO`.
4. **WhatsApp:**
   - Criar agendamento próximo em barbearia fictícia; executar `processarLembretesAutomaticos()` em modo de teste; `totalElegiveis` deve ser 0 para as fictícias.
5. **Preservação:**
   - `/` mantém cabeçalho BarberGold, logo `logo-jg-barbearia.png`, serviços, profissionais, expediente e agendamentos existentes.

---

## 9. Proteção da produção

- Nenhuma migration ou seed é executada sem confirmação explícita do ambiente-alvo.
- Backup e dump antes de qualquer aplicação.
- Teste completo em cópia ou projeto staging antes da produção.
- Dados fictícios marcados com `ficticia = true` e sem notificações.
- Dados da João Guilherme Barbearia preservados por `barbearia_id = 'joao-guilherme'` (default).

---

## 10. Pendências para aprovação

1. Confirmar se o projeto Supabase do `.env.local` é produção ou ambiente de testes.
2. Aprovar a migration, a autenticação individual por barbearia e o seed demo separado.
3. Decidir se o ambiente demo usará projeto Supabase separado ou `supabase start` local.
