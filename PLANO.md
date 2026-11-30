# Plano de construção — Agendamento da barbearia

**Base:** [PRD.md](PRD.md) versão 1.1, 30 de novembro de 2026  
**Stack já no repositório:** Next.js 16, React 19, TypeScript, Tailwind  
**Persistência desta entrega:** LocalStorage no navegador  
**Supabase:** schema pronto, projeto ainda não ligado

O PRD é a baseline. Este plano só ordena a construção do MVP (seções 4 a 18). A seção 21 fica de fora: sem API no fluxo da tela, sem WhatsApp, sem pagamento, sem login de cliente e sem dashboard financeiro.

## O que já está pronto

- A home em `app/page.tsx` é só o título. Ainda não há reserva, agenda nem cadastro.
- A migration `supabase/migrations/20261130192700_esquema_mvp.sql` cria tabelas, regras do banco, dados da seção 18 e o acesso mínimo.
- `.env.example` lista as variáveis. `.env.local` é a cópia local, vazia, para preencher quando o projeto Supabase existir. O app ainda não lê esse arquivo.

Enquanto o Supabase não estiver ligado, nenhuma tela chama o banco. A migration espera no repositório.

## Como o app fica organizado

A interface pede e mostra. A regra decide se a reserva pode existir. Só a pasta `storage` fala com o LocalStorage. Quando o Supabase entrar, troca-se a implementação dessa pasta. As telas e as regras permanecem.

```text
app/                  telas (App Router)
components/           partes visuais reutilizáveis
models/               Serviço, Profissional, Agendamento, Configuração
services/             regras: serviços, profissionais, agenda, disponibilidade, admin
storage/              contrato de persistência + implementação LocalStorage
utils/                telefone, data local, id
constants/            chaves, status, senha inicial, expediente padrão
supabase/migrations/  schema para o dia em que o projeto for ligado
```

O PRD cita HTML puro ou React com Vite. O repositório já é Next.js, então as telas nascem em `app/` e o restante das pastas segue o PRD.

### Telas

| Rota | Quem usa | O que faz |
| --- | --- | --- |
| `/` | Cliente | Serviço, profissional, data, horário, nome, telefone, observação e confirmação |
| `/consultar` | Cliente | Busca pelo telefone e cancelamento de futuro ainda Agendado |
| `/admin` | Dono | Senha local, serviços, profissionais, expediente, agenda e conclusão |

### Módulos de regra

| Módulo | Responsabilidade | Requisitos |
| --- | --- | --- |
| `services/servicos` | Criar e editar. Para o cliente, só ativos. Sem exclusão. | RF01, RF07 |
| `services/profissionais` | Criar e editar. Para o cliente, só ativos. Sem exclusão. | RF02, RF08 |
| `services/disponibilidade` | Grade de 30 minutos, expediente, duração, passado e ocupação | RF03 |
| `services/agenda` | Criar, listar, buscar por telefone, cancelar, concluir | RF04–RF06, RF10, RF12 |
| `services/admin` | Conferir a senha e gravar o expediente | RF09, RF11 |

A tela não calcula horário livre, não muda status e não lê o storage.

## Ordem de construção

Cada fase termina utilizável. A seguinte não começa com a anterior pela metade.

### 1. Modelos, constantes e utilitários

Traduzir a seção 13 para TypeScript.

- Status: `Agendado`, `Cancelado`, `Concluído`.
- Dias: `segunda` a `domingo`.
- Chaves: `barbershop_services`, `barbershop_professionals`, `barbershop_appointments`, `barbershop_settings`.
- Senha inicial do protótipo: `1234`. Intervalo: 30.
- Telefone: guardar só dígitos (`24998179981`). A busca aceita máscara.
- Data e hora: relógio local do navegador. Não oferecer instante que já passou.
- Id: UUID na criação. Os registros de demonstração usam os ids fixos da seção 18.

### 2. Storage no navegador

Um contrato com ler e gravar as quatro chaves. A implementação LocalStorage:

- No primeiro acesso, grava os cinco serviços, os três profissionais, a senha `1234` e o expediente padrão.
- A agenda começa vazia.
- Serviço e profissional inativos continuam no storage para a agenda antiga mostrar o nome.

O contrato já deixa o lugar da futura implementação Supabase, sem cliente nem chamada de rede nesta fase.

### 3. Regras

Cobrir os cenários 1 a 7 da seção 17 antes de polir tela.

- Novo agendamento nasce `Agendado`.
- Dois `Agendado` do mesmo profissional não se cruzam. A comparação usa o intervalo inteiro, não só o início. Corte de 60 minutos às 09:00 ocupa 09:00 e 09:30.
- O início só aparece se a duração cabe antes do fechamento. Com fim às 19:00, 60 minutos não começa às 18:30.
- Cancelar futuro `Agendado` passa a `Cancelado` e devolve o horário.
- Só o dono muda `Agendado` para `Concluído`.
- `Cancelado` e `Concluído` não voltam.
- Só `Agendado` bloqueia horário.
- Dia fechado não oferece horário. Domingo padrão é fechado.
- Grade: de 30 em 30 minutos, dentro do expediente daquele dia.
- Nome e telefone obrigatórios. Observação opcional.

### 4. Fluxo do cliente

Na ordem da seção 6: serviços ativos com duração e preço, profissional ativo, data, horário livre, nome, telefone, observação, confirmação na tela com serviço, profissional, data e horário.

Em `/consultar`: telefone, lista daquele número, cancelar só o que ainda é futuro e `Agendado`.

Layout utilizável no celular e no desktop.

### 5. Fluxo do dono

Senha local na entrada de `/admin`. Sem cadastro de usuário, sem recuperação e sem sessão de servidor.

- Serviços: nome, duração, preço, ativo. Edição sim, exclusão não.
- Profissionais: nome e ativo. Edição sim, exclusão não.
- Expediente: por dia, aberto ou fechado, início e fim.
- Agenda: cliente, telefone, serviço, profissional, data, horário e status.
- Concluir um `Agendado`.

Agendamento antigo continua mostrando serviço e profissional depois da inativação.

### 6. Aceite

Percorrer no navegador os sete cenários da seção 17 e os doze requisitos funcionais. Conferir que atualizar a página mantém os dados.

## Banco preparado para o Supabase

A migration espelha a seção 13 em tabelas, com nomes em snake_case.

| PRD / LocalStorage | Tabela | Observação |
| --- | --- | --- |
| Serviço | `servicos` | id texto, como `svc-corte-masculino` |
| Profissional | `profissionais` | id texto, como `pro-joao` |
| Agendamento | `agendamentos` | id UUID; telefone só com 10 ou 11 dígitos |
| `senhaAdmin` e `intervaloMinutos` | `configuracao` | uma linha, id = 1 |
| `expediente` | `expediente` | uma linha por dia |

Regras que o banco já segura, para valer também quando houver mais de um navegador:

- Novo agendamento só entra como `Agendado`.
- Transição só de `Agendado` para `Cancelado` ou `Concluído`.
- Sobreposição de `Agendado` no mesmo profissional é rejeitada pelo intervalo `[início, fim)`.
- `DELETE` em serviço ou profissional falha. A retirada é `ativo = false`.
- Expediente aberto exige início e fim, com início antes do fim.
- A migration já insere os dados da seção 18. Não insere agendamento.

`duracao_minutos` fica gravada no agendamento. Se o dono mudar a duração do serviço depois, a reserva antiga conserva o intervalo com que foi marcada.

A senha do protótipo fica em `configuracao.senha_admin`, valor `1234`. Ela não vai para o `.env`. O acesso não cria usuário nem sessão no Supabase Auth. A policy de RLS deixa a chave anônima ler só o catálogo ativo e o expediente. Agenda, senha e cadastro ficam com a service role, no servidor, quando o banco for ligado.

### Quem pode ler o quê

Não existe login do Supabase nesta versão. Por isso a chave anônima não enxerga telefone nem senha.

| Papel | Pode |
| --- | --- |
| `anon` / `authenticated` | Ler serviço ativo, profissional ativo e expediente |
| `service_role` | Escrever e ler o restante, no servidor |

A chave `service_role` fica só em variável sem `NEXT_PUBLIC_`. A agenda do dono, a reserva e o cancelamento, quando o banco entrar, passam por código de servidor.

Horário passado continua na aplicação. O PRD usa o relógio do navegador, e o banco não tem esse relógio.

## Quando o Supabase for criado

1. Criar o projeto no painel.
2. Copiar URL, anon key, service role, reference id e senha do banco para `.env.local`.
3. No terminal, na pasta do repositório:

```powershell
npx supabase login
npx supabase link --project-ref <SUPABASE_PROJECT_REF>
npx supabase db push
```

`db push` aplica `supabase/migrations/20261130192700_esquema_mvp.sql`. Se o CLI pedir a senha do banco, usar `SUPABASE_DB_PASSWORD`.

4. Conferir no painel: cinco serviços, três profissionais, sete dias de expediente, uma linha em `configuracao`, zero agendamentos.
5. Só então implementar `storage` com o cliente Supabase, atrás do mesmo contrato do LocalStorage. Até esse passo, o MVP entregue segue nas quatro chaves do navegador.

## Variáveis

| Variável | Onde nasce | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | local | Endereço do app. Padrão `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` | Settings → API | URL do projeto |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Settings → API | Leitura pública do catálogo |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API | Servidor. Não expor no navegador |
| `SUPABASE_PROJECT_REF` | Settings → General | `supabase link` |
| `SUPABASE_DB_PASSWORD` | senha definida na criação do projeto | `supabase db push` |
| `SUPABASE_ACCESS_TOKEN` | Account → Access Tokens | Login da CLI |

## Fora deste plano

Seção 21 do PRD: agendamento remoto como produto separado, financeiro, comissão, pagamento, pacote, WhatsApp/SMS, app nativo, conta de cliente e multiunidade. O schema atual não cria tabela para isso. Uma versão nova do PRD precede qualquer tabela extra.
