# Plano técnico: SaaS multiempresa BarberGold

> **Status:** código local implementado em etapas revisáveis. **A migration `supabase/migrations/20261203120000_multiempresa_barbearias.sql` é apenas um arquivo local e NÃO foi aplicada a nenhum banco.**

---

## 1. Diagnóstico do ambiente e segurança

- Nenhuma credencial, chave, token ou referência de projeto é registrada neste documento.
- Antes de aplicar qualquer migration em um banco, é obrigatório confirmar explicitamente se o projeto-alvo é **staging/teste** ou **produção**, e executar backup lógico completo antes de qualquer alteração.
- A aplicação acessa o Supabase exclusivamente pelo servidor (`service_role`), que ignora RLS; por isso, todas as verificações de tenant também são aplicadas explicitamente no servidor (`storage/supabase.ts`, `services/*`, `app/acoes.ts`, `lib/sessao-admin.ts`, `lib/sessao-cliente.ts`).

---

## 2. Decisões de arquitetura aplicadas no código local

1. **Contexto explícito de barbearia (`lib/tenant.ts`):**
   - A rota `/` e suas subrotas (`/agendar`, `/consultar`, `/admin`) continuam abrindo a **João Guilherme Barbearia**, identificada internamente como `joao-guilherme`, preservando o cabeçalho BarberGold e o logotipo `/logo-jg-barbearia.png`.
   - Outras empresas são acessadas por `/b/[slug]` (e `/b/[slug]/agendar`, `/b/[slug]/consultar`, `/b/[slug]/admin`). O servidor resolve e valida se a barbearia existe e está ativa.
2. **Isolamento por `barbeariaId` em todas as leituras e gravações:**
   - Todos os métodos de `Repositorio` recebem `barbeariaId` explícito e filtram diretamente na consulta SQL (`.eq('barbearia_id', barbeariaId)`).
   - Consultas específicas no banco para disponibilidade (`listarAgendamentosPorPeriodo`), consulta por telefone (`listarAgendamentosPorTelefone`), busca por ID (`obterAgendamentoPorId`) e verificação de vínculo de profissional (`profissionalPossuiAgendamentos`).
3. **Integridade no banco (`supabase/migrations/20261203120000_multiempresa_barbearias.sql`):**
   - PKs compostas `(barbearia_id, id)` em `servicos` e `profissionais`, `(barbearia_id)` em `configuracao` e `(barbearia_id, dia)` em `expediente`.
   - FKs compostas `(barbearia_id, servico_id)` e `(barbearia_id, profissional_id)` em `agendamentos`.
   - `agendamentos_sem_sobreposicao` incluindo `barbearia_id with =`.
   - Constraint `barbearias_ficticia_sem_notificacao` impedindo `ficticia = true` com `notificacoes_ativas = true`.
4. **Autenticação administrativa individual:**
   - Tabela `usuarios_admin` por barbearia (`barbearia_id`, `email`, `nome`, `senha_hash`, `papel`, `ativo`).
   - Hash de senha com `crypto.scrypt` + salt aleatório (`lib/senha.ts`).
   - Cookie httpOnly assinado por HMAC-SHA256 vinculado a `(barbeariaId, usuarioId)` (`lib/sessao-admin.ts`), revalidando que o usuário continua ativo na barbearia.
5. **Autorização nas ações públicas:**
   - `consultarPorTelefone` e `confirmarReserva` emitem cookie httpOnly assinado por HMAC vinculado a `(barbeariaId, telefone)` (`lib/sessao-cliente.ts`).
   - `cancelarReserva` exige sessão de cliente válida para aquele `(barbeariaId, telefone)` e verifica que o agendamento pertence exatamente àquela barbearia e àquele telefone.
6. **Endurecimento de RLS:**
   - Revogação de `SELECT` direto para `anon` e `authenticated` nas tabelas de dados, mantendo RLS habilitado em todas as tabelas (nenhuma tela consulta o Supabase direto do navegador).
7. **Lembretes WhatsApp isolados e sem duplicidade:**
   - `app/api/cron/lembretes/route.ts` bloqueia obrigatoriamente quando `CRON_SECRET` está ausente ou não confere (comparação em tempo constante).
   - `services/lembretes.ts` processa apenas barbearias com `ativa = true`, `ficticia = false` e `notificacoes_ativas = true`.
   - Reivindicação atômica via `reivindicar_lembretes_pendentes` (`FOR UPDATE SKIP LOCKED` + `lembrete_lock_em`) impedindo envios duplicados em execuções concorrentes.
8. **Duração histórica dos agendamentos:**
   - `Agendamento.duracaoMinutos` lido diretamente de `agendamentos.duracao_minutos` e utilizado tanto na disponibilidade (`intervalosOcupados`) quanto na exibição (`detalhar`).

---

## 3. Auditoria de dados antes e depois de uma futura migração

Antes de aplicar a migration em qualquer ambiente, executar e registrar as contagens originais:

```sql
-- Pré-migração: contagens de referência
select 'servicos' as tabela, count(*) as total from public.servicos
union all select 'profissionais', count(*) from public.profissionais
union all select 'agendamentos', count(*) from public.agendamentos
union all select 'expediente', count(*) from public.expediente
union all select 'configuracao', count(*) from public.configuracao;

-- Pré-migração: confirmar ausência de referências órfãs
select count(*) as agendamentos_sem_servico
from public.agendamentos a
left join public.servicos s on s.id = a.servico_id
where s.id is null;

select count(*) as agendamentos_sem_profissional
from public.agendamentos a
left join public.profissionais p on p.id = a.profissional_id
where p.id is null;
```

Após aplicar a migration em cópia de teste (e posteriormente no ambiente aprovado), conferir:

```sql
-- Pós-migração: 100% dos registros existentes associados a 'joao-guilherme'
select 'servicos' as tabela, count(*) as total, count(*) filter (where barbearia_id = 'joao-guilherme') as jg from public.servicos
union all select 'profissionais', count(*), count(*) filter (where barbearia_id = 'joao-guilherme') from public.profissionais
union all select 'agendamentos', count(*), count(*) filter (where barbearia_id = 'joao-guilherme') from public.agendamentos
union all select 'expediente', count(*), count(*) filter (where barbearia_id = 'joao-guilherme') from public.expediente
union all select 'configuracao', count(*), count(*) filter (where barbearia_id = 'joao-guilherme') from public.configuracao;
```

Todos os valores `total` devem coincidir com `jg` e com as contagens pré-migração.

---

## 4. Backup e rollback

### Backup obrigatório antes de aplicar
1. Dump lógico fora do Git:
   - `supabase db dump --schema public -f backups/pre-multiempresa-schema.sql`
   - `supabase db dump --data-only --schema public -f backups/pre-multiempresa-data.sql`
2. Confirmar ponto de restauração nativo no painel do projeto.
3. Testar a migration primeiro em uma cópia restaurada do dump.

### Rollback
- Erro durante a execução: revertido automaticamente pela transação (`begin ... commit`).
- Reversão após aplicada (antes de existirem dados reais de outros tenants): restaurar o dump `pre-multiempresa` ou remover registros de tenants diferentes de `joao-guilherme` e restaurar PKs/FKs/policies anteriores.

---

## 5. Pendências operacionais antes de ir ao ar

1. Confirmar qual projeto Supabase é teste/staging e qual é produção.
2. Criar ao menos um usuário administrativo em `usuarios_admin` para `joao-guilherme` com senha gerada em hash `scrypt` antes de ativar o login em produção (sem gravar credenciais no repositório).
3. Configurar `CRON_SECRET` no ambiente de execução do cron (o endpoint agora bloqueia se ausente).
4. Executar as validações descritas na etapa posterior em ambiente isolado.
