# PRD — MVP de Agendamento para Barbearia

**Status:** Finalizado  
**Versão do documento:** 1.1  
**Data:** 30 de novembro de 2026  
**Escopo desta versão:** MVP local, executado no navegador

Este documento está fechado para implementação. O que se constrói agora é o MVP das seções 4 a 18. A seção 21 registra a V2 e fica fora desta entrega.

## Sumário

1. [Visão geral do produto](#1-visão-geral-do-produto)
2. [Problema a ser resolvido](#2-problema-a-ser-resolvido)
3. [Objetivos do produto](#3-objetivos-do-produto)
4. [Atores](#4-atores)
5. [Escopo do MVP](#5-escopo-do-mvp)
6. [Fluxo do cliente](#6-fluxo-do-cliente)
7. [Fluxo administrativo](#7-fluxo-administrativo)
8. [Funcionalidades do cliente](#8-funcionalidades-do-cliente)
9. [Funcionalidades administrativas](#9-funcionalidades-administrativas)
10. [Horário de funcionamento](#10-horário-de-funcionamento)
11. [Status dos agendamentos](#11-status-dos-agendamentos)
12. [Regras de negócio](#12-regras-de-negócio)
13. [Estrutura de dados](#13-estrutura-de-dados)
14. [Arquitetura técnica](#14-arquitetura-técnica)
15. [Requisitos funcionais](#15-requisitos-funcionais)
16. [Requisitos não funcionais](#16-requisitos-não-funcionais)
17. [Critérios de aceite](#17-critérios-de-aceite)
18. [Dados iniciais para demonstração](#18-dados-iniciais-para-demonstração)
19. [Limitações conhecidas do MVP](#19-limitações-conhecidas-do-mvp)
20. [Itens fora do escopo](#20-itens-fora-do-escopo)
21. [Evoluções futuras (V2)](#21-evoluções-futuras-v2)
22. [Fechamento](#22-fechamento)

## 1. Visão geral do produto

O produto é um sistema de agendamento para uma única barbearia. O cliente escolhe o serviço, o profissional, a data e o horário e confirma a reserva informando nome e telefone. O dono cadastra os tipos de corte, os profissionais e o expediente, acompanha a agenda e conclui os atendimentos.

A primeira versão é um protótipo local. A aplicação abre no navegador da barbearia, sem backend e sem banco de dados online. Os dados ficam no LocalStorage desse navegador e permanecem depois de atualizar a página.

O cliente faz a reserva nessa tela, no aparelho da barbearia. Agendar à distância, pelo celular do cliente, depende de uma API e fica para a V2.

## 2. Problema a ser resolvido

A barbearia depende de telefone e mensagens para marcar horários. Esse contato manual gera três dificuldades:

- **Conflito de horário.** Duas reservas caem no mesmo profissional e no mesmo intervalo porque cada pedido fica numa conversa diferente.
- **Horário esquecido.** O cliente marca e depois não é avisado de novo sobre aquele agendamento.
- **Horários livres pouco visíveis.** Fica difícil saber o que ainda está livre na semana sem perguntar para a barbearia.

O produto responde a cada uma assim:

- **Uma agenda só.** Toda reserva entra no mesmo lugar. O horário ocupado deixa de aparecer para outro cliente. Isso já vale no MVP.
- **Mensagem de alerta.** O cliente recebe uma mensagem avisando do agendamento que ele marcou, para não esquecer o horário. Isso entra na V2.
- **Horários livres toda segunda-feira.** O aplicativo avisa os clientes, toda segunda-feira, quais horários daquela semana ainda estão livres. Isso entra na V2.

No MVP, o cliente vê duração, preço e horários livres na hora da reserva, e o dono acompanha tudo nessa agenda única.

## 3. Objetivos do produto

- Permitir que o cliente reserve um horário sem ligar ou mandar mensagem para a barbearia.
- Mostrar só horários que respeitam o expediente, a duração do serviço e a agenda do profissional.
- Dar ao dono o cadastro dos próprios cortes, dos profissionais e do horário de funcionamento.
- Guardar os dados no navegador, com caminho claro para trocar o LocalStorage por uma API no futuro.
- Manter a primeira versão pequena: uma barbearia, dois atores, sem login de cliente e sem pagamentos.

## 4. Atores

O MVP tem dois atores. Não há gerente, recepcionista nem outros estabelecimentos.

### Dono

Único administrador. Cadastra e edita serviços e profissionais, configura o expediente, consulta a agenda completa e marca o atendimento como concluído. A área administrativa exige a senha local do protótipo. O dono não escolhe serviço, data e horário no lugar do cliente.

### Cliente

Não cria conta e não acessa a administração. Na reserva, escolhe serviço, profissional, data e horário, informa nome e telefone e pode acrescentar uma observação. Depois consulta e cancela os próprios agendamentos informando o telefone.

No MVP essa escolha acontece no navegador da barbearia, onde os dados estão salvos.

## 5. Escopo do MVP

Entra nesta versão:

- Reserva feita pelo cliente, com confirmação na tela.
- Consulta e cancelamento pelo telefone.
- Cadastro de serviços e profissionais, com ativo e inativo.
- Configuração do expediente e grade automática de 30 minutos.
- Agenda do dono com todos os agendamentos.
- Conclusão do atendimento somente pelo dono.
- Senha local simples na área administrativa.
- Persistência em LocalStorage.
- Layout utilizável em desktop e celular.

Fica de fora tudo o que depende de servidor, de outro aparelho ou de operação financeira. Essas capacidades estão especificadas em [Evoluções futuras](#21-evoluções-futuras-v2) e listadas em [Itens fora do escopo](#20-itens-fora-do-escopo).

## 6. Fluxo do cliente

Este é o fluxo principal do usuário.

1. Visualizar os serviços ativos, com duração e preço.
2. Escolher um serviço.
3. Escolher um profissional ativo.
4. Escolher uma data.
5. Escolher um horário disponível.
6. Informar nome e telefone. A observação é opcional.
7. Confirmar o agendamento.
8. Ver a confirmação na tela, com serviço, profissional, data e horário.

Consulta e cancelamento ficam fora desse caminho e partem do telefone:

1. Informar o telefone.
2. Ver os agendamentos ligados a esse número.
3. Cancelar um agendamento futuro que ainda esteja Agendado.

## 7. Fluxo administrativo

1. Informar a senha local.
2. Cadastrar ou editar serviços: nome, duração em minutos, preço e status.
3. Cadastrar ou editar profissionais: nome e status.
4. Ajustar o expediente de cada dia da semana.
5. Abrir a agenda e ver cliente, telefone, serviço, profissional, data, horário e status.
6. Marcar um agendamento Agendado como Concluído.

Serviço e profissional não são apagados. O dono inativa o registro quando ele não deve mais aparecer para novas reservas.

## 8. Funcionalidades do cliente

- Visualizar os serviços disponíveis.
- Visualizar a duração e o preço de cada serviço.
- Escolher um profissional.
- Escolher uma data.
- Escolher um horário disponível.
- Informar nome e telefone.
- Informar observações opcionais.
- Confirmar um agendamento.
- Receber a confirmação na tela.
- Consultar agendamentos pelo telefone.
- Cancelar um agendamento futuro com status Agendado.

O cliente não cria conta e não faz login.

## 9. Funcionalidades administrativas

Exclusivas do dono.

### Cadastro de serviços

- Nome
- Duração em minutos
- Preço
- Status ativo ou inativo

O dono cadastra os próprios tipos de corte. Os cinco serviços iniciais são dados de demonstração e podem ser editados.

### Cadastro de profissionais

- Nome
- Status ativo ou inativo

### Expediente

Configuração do horário de funcionamento por dia da semana. A grade de horários é gerada a partir dessa configuração.

### Agenda

Lista simples de todos os agendamentos, com:

- Cliente
- Telefone
- Serviço
- Profissional
- Data
- Horário
- Status

### Conclusão

O dono altera o status de Agendado para Concluído.

### Acesso

A área administrativa fica atrás de uma senha simples local. Não há cadastro de usuários, perfil, recuperação de senha nem sessão de servidor.

## 10. Horário de funcionamento

### Padrão

| Dia | Funcionamento |
| --- | --- |
| Segunda a sexta | 09:00 às 19:00 |
| Sábado | 08:00 às 17:00 |
| Domingo | Fechado |

### Configuração

- O dono altera, para cada dia, se está aberto e qual é o início e o fim.
- Os horários disponíveis nascem de 30 em 30 minutos dentro do intervalo aberto.
- Dia fechado, inclusive o domingo padrão, não oferece horário.
- A grade usa o relógio local do navegador.

Exemplo de grade na segunda-feira padrão: 09:00, 09:30, 10:00, e assim por diante, até o último início que ainda comporta a duração do serviço antes das 19:00.

## 11. Status dos agendamentos

| Status | Significado |
| --- | --- |
| Agendado | Reserva confirmada. Ocupa o profissional. |
| Cancelado | Reserva desfeita. O horário volta a ficar livre. |
| Concluído | Atendimento encerrado pelo dono. |

Todo agendamento novo nasce Agendado.

Transições permitidas:

- Agendado para Cancelado, pelo cliente, quando a data e a hora ainda não passaram.
- Agendado para Concluído, somente pelo dono.

Cancelado e Concluído não voltam para Agendado. O MVP não reabre agendamento encerrado.

Somente o status Agendado ocupa horário. Cancelado e Concluído não bloqueiam nova reserva.

## 12. Regras de negócio

- Um profissional não pode ter dois agendamentos Agendados que se sobreponham.
- Horário ocupado não aparece como disponível.
- Ao cancelar, o horário volta a ficar disponível.
- O cliente não cria conta e não faz login.
- Todo agendamento contém cliente, telefone, serviço, profissional, data e horário.
- Nome e telefone são obrigatórios. Observação é opcional.
- Não é permitido agendar data ou horário já passado.
- Não é permitido cancelar agendamento já realizado, já Concluído ou já Cancelado.
- O sistema respeita o expediente configurado.
- Serviço inativo e profissional inativo não aparecem para nova reserva.
- Agendamento já feito continua exibindo o serviço e o profissional mesmo depois da inativação.
- Serviço e profissional não são excluídos. A retirada da oferta é feita por inativação.
- A duração do serviço bloqueia os intervalos seguintes do mesmo profissional. Um serviço de 60 minutos a partir das 09:00 ocupa 09:00 e 09:30.
- O horário só aparece se a duração inteira cabe antes do fechamento. Com fechamento às 19:00, um serviço de 60 minutos não pode começar às 18:30.
- A comparação de conflito usa o intervalo real do serviço, não apenas o horário de início.
- Data e hora de referência são as do navegador, no fuso local. Não há relógio de servidor.
- O telefone é gravado apenas com dígitos, no formato `24998179981`.
- A consulta ignora parênteses, espaços e hífen. `(24) 99817-9981` encontra o registro `24998179981`.
- A senha administrativa padrão do protótipo é `1234`.

## 13. Estrutura de dados

Cada entidade tem um identificador único, gerado na criação. O protótipo pode usar um UUID.

### Serviço

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| id | Sim | Identificador único |
| nome | Sim | Nome do corte ou serviço |
| duracaoMinutos | Sim | Duração em minutos |
| preco | Sim | Preço numérico |
| ativo | Sim | `true` ou `false` |

```json
{
  "id": "svc-corte-masculino",
  "nome": "Corte Masculino",
  "duracaoMinutos": 30,
  "preco": 45,
  "ativo": true
}
```

### Profissional

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| id | Sim | Identificador único |
| nome | Sim | Nome do profissional |
| ativo | Sim | `true` ou `false` |

```json
{
  "id": "pro-joao",
  "nome": "João",
  "ativo": true
}
```

### Agendamento

| Campo | Obrigatório | Descrição |
| --- | --- | --- |
| id | Sim | Identificador único |
| clienteNome | Sim | Nome do cliente |
| telefone | Sim | Dígitos, exemplo `24998179981` |
| servicoId | Sim | Referência ao serviço |
| profissionalId | Sim | Referência ao profissional |
| data | Sim | Data local, `AAAA-MM-DD` |
| horario | Sim | Início local, `HH:mm` |
| observacoes | Não | Texto livre |
| status | Sim | `Agendado`, `Cancelado` ou `Concluído` |
| criadoEm | Sim | Data e hora local da criação |

```json
{
  "id": "apt-001",
  "clienteNome": "André Souza",
  "telefone": "24998179981",
  "servicoId": "svc-corte-masculino",
  "profissionalId": "pro-joao",
  "data": "2026-12-02",
  "horario": "09:00",
  "observacoes": "",
  "status": "Agendado",
  "criadoEm": "2026-11-30T15:28:00"
}
```

### Configuração de expediente

Fica em `barbershop_settings`, junto com a senha administrativa. Não é uma entidade com lista de IDs: é um único objeto de configuração.

| Campo | Descrição |
| --- | --- |
| senhaAdmin | Senha local do dono. Padrão: `1234` |
| intervaloMinutos | Sempre 30 neste MVP |
| expediente | Um bloco por dia: `aberto`, `inicio` e `fim` |

Dias: `segunda`, `terca`, `quarta`, `quinta`, `sexta`, `sabado`, `domingo`.

```json
{
  "senhaAdmin": "1234",
  "intervaloMinutos": 30,
  "expediente": {
    "segunda": { "aberto": true, "inicio": "09:00", "fim": "19:00" },
    "terca": { "aberto": true, "inicio": "09:00", "fim": "19:00" },
    "quarta": { "aberto": true, "inicio": "09:00", "fim": "19:00" },
    "quinta": { "aberto": true, "inicio": "09:00", "fim": "19:00" },
    "sexta": { "aberto": true, "inicio": "09:00", "fim": "19:00" },
    "sabado": { "aberto": true, "inicio": "08:00", "fim": "17:00" },
    "domingo": { "aberto": false, "inicio": null, "fim": null }
  }
}
```

## 14. Arquitetura técnica

### Objetivo

Separar tela, regra e armazenamento para o MVP continuar simples e a V2 trocar o LocalStorage por uma API sem reescrever as telas.

A interface coleta dados e mostra resultado. A regra decide se a reserva pode existir. A persistência é o único lugar que fala com o LocalStorage.

### Diagrama geral

```mermaid
flowchart TB
  subgraph interface [Interface]
    telasCliente[TelasDoCliente]
    telasAdmin[TelasDoDono]
  end

  subgraph regras [RegrasDeNegocio]
    modServicos[Servicos]
    modProfissionais[Profissionais]
    modAgenda[Agenda]
    modDisponibilidade[Disponibilidade]
    modAdmin[Administrativo]
  end

  subgraph persistencia [Persistencia]
    storage[CamadaDeStorage]
  end

  subgraph dados [LocalStorage]
    kServices[barbershop_services]
    kProfessionals[barbershop_professionals]
    kAppointments[barbershop_appointments]
    kSettings[barbershop_settings]
  end

  telasCliente --> modServicos
  telasCliente --> modProfissionais
  telasCliente --> modAgenda
  telasCliente --> modDisponibilidade
  telasAdmin --> modAdmin
  telasAdmin --> modServicos
  telasAdmin --> modProfissionais
  telasAdmin --> modAgenda
  modServicos --> storage
  modProfissionais --> storage
  modAgenda --> storage
  modDisponibilidade --> storage
  modAdmin --> storage
  storage --> kServices
  storage --> kProfessionals
  storage --> kAppointments
  storage --> kSettings
```

### Camadas

| Camada | Responsabilidade |
| --- | --- |
| Interface | Telas, formulários, navegação e mensagens. Chama os módulos de negócio e renderiza o que eles devolvem. |
| Regras de negócio | Disponibilidade, conflito de horário, duração, expediente, horário local, telefone normalizado e transição de status. |
| Persistência | Ler e gravar as quatro chaves do LocalStorage. Entregar e receber objetos já no formato da estrutura de dados. |

A interface não calcula disponibilidade, não valida status e não lê o LocalStorage. Uma regra nova entra no módulo de negócio correspondente. Uma chave nova de armazenamento entra só na persistência.

### Módulos

| Módulo | Responsabilidade |
| --- | --- |
| Serviços | Cadastrar e editar nome, duração, preço e status. Listar somente ativos para o cliente. |
| Profissionais | Cadastrar e editar nome e status. Listar somente ativos para o cliente. |
| Agenda | Criar agendamento, listar todos, buscar por telefone, cancelar e concluir. |
| Disponibilidade | Gerar horários de 30 minutos e aplicar expediente, horário passado, duração e ocupação. |
| Administrativo | Validar a senha local, gravar o expediente e oferecer a visão completa da agenda ao dono. |

### Chaves do LocalStorage

| Chave | Conteúdo |
| --- | --- |
| `barbershop_services` | Lista de serviços |
| `barbershop_professionals` | Lista de profissionais |
| `barbershop_appointments` | Lista de agendamentos |
| `barbershop_settings` | Senha administrativa e expediente |

No primeiro acesso, se as chaves não existirem, a persistência grava os dados de demonstração e o expediente padrão.

### Recomendação tecnológica

O MVP pode ser implementado em qualquer uma destas bases. As duas obedecem às mesmas camadas e às mesmas pastas.

- HTML, CSS e JavaScript puro.
- React + Vite + TypeScript.

A escolha da stack não altera atores, regras, chaves nem fluxos.

### Estrutura de pastas

```text
components/
pages/
services/
storage/
models/
utils/
constants/
```

| Pasta | Uso |
| --- | --- |
| `components` | Partes visuais reutilizáveis |
| `pages` | Telas do cliente e do dono |
| `services` | Módulos de regra: serviços, profissionais, agenda, disponibilidade e administrativo |
| `storage` | Acesso ao LocalStorage e, no futuro, à API |
| `models` | Formato de Serviço, Profissional, Agendamento e Configuração |
| `utils` | Telefone, data local e geração de ID |
| `constants` | Chaves do LocalStorage, status e senha inicial |

### Evolução do MVP para a V2

As telas continuam chamando os módulos de negócio. Os módulos continuam chamando uma interface de persistência. Na V2, a implementação dessa interface deixa de usar LocalStorage e passa a chamar a API.

A separação entre frontend e backend preserva a interface e os módulos de negócio. As telas não conhecem URL, banco nem formato cru do armazenamento. O fluxo do cliente e o fluxo do dono permanecem. O detalhe dessa evolução está em [Separação de frontend e backend](#212-separação-de-frontend-e-backend).

### Segurança do MVP

A senha existe para separar a área do dono da tela de reserva no mesmo navegador. Ela não protege os dados contra quem tem acesso ao aparelho ou às ferramentas do navegador.

Limitações desta versão:

- Senha simples, com valor padrão `1234`.
- Senha e demais dados sem criptografia.
- Sem controle avançado de acesso, sem usuários e sem permissões.
- Dados legíveis no LocalStorage do navegador.

### Manutenção e escala

- Regra de agenda, status, expediente e telefone mora em `services`.
- Leitura e gravação moram em `storage`.
- Texto de tela, ordem dos campos e navegação moram em `pages` e `components`.
- Quando surgir backend, a pasta `storage` ganha um cliente HTTP e as telas permanecem.

## 15. Requisitos funcionais

| ID | Requisito |
| --- | --- |
| RF01 | O cliente visualiza os serviços ativos, com nome, duração e preço. |
| RF02 | O cliente escolhe um profissional ativo. |
| RF03 | O cliente escolhe uma data e um horário disponível. |
| RF04 | O cliente informa nome e telefone, pode informar observação e confirma o agendamento. |
| RF05 | O cliente consulta os agendamentos informando o telefone. |
| RF06 | O cliente cancela um agendamento futuro com status Agendado. |
| RF07 | O dono cadastra e edita serviços, sem exclusão. A retirada da oferta é por inativação. |
| RF08 | O dono cadastra e edita profissionais, sem exclusão. A retirada da oferta é por inativação. |
| RF09 | O dono configura o expediente de cada dia da semana. |
| RF10 | O dono visualiza todos os agendamentos na agenda. |
| RF11 | A área do dono exige a senha local. |
| RF12 | Somente o dono conclui um agendamento, mudando o status de Agendado para Concluído. |

## 16. Requisitos não funcionais

| ID | Requisito |
| --- | --- |
| RNF01 | A interface é simples e intuitiva. |
| RNF02 | As operações de reserva, consulta, cancelamento e cadastro respondem na hora, no próprio navegador. |
| RNF03 | A navegação funciona bem no celular. |
| RNF04 | Os dados permanecem no LocalStorage depois de atualizar a página. |
| RNF05 | A aplicação funciona localmente, sem backend e sem banco online. |
| RNF06 | O layout é utilizável em desktop e em celular. |
| RNF07 | As regras ficam fora da interface e a persistência fica isolada, pronta para ser trocada por uma API. |
| RNF08 | Data e hora usam o relógio local do navegador. |

## 17. Critérios de aceite

### Cenário 1 — Reserva com horário livre

- Dado um horário disponível,
- quando o cliente concluir o preenchimento e confirmar,
- então o sistema cria o agendamento com status Agendado.

### Cenário 2 — Horário ocupado

- Dado um horário já ocupado para determinado profissional,
- quando outro cliente tentar reservar um intervalo que cruze esse horário,
- então o sistema impede o agendamento.

### Cenário 3 — Consulta pelo telefone

- Dado um agendamento existente com telefone `24998179981`,
- quando o cliente informar esse número, com ou sem máscara,
- então o sistema exibe os agendamentos desse telefone.

### Cenário 4 — Cancelamento

- Dado um agendamento futuro com status Agendado,
- quando o cliente solicitar o cancelamento,
- então o sistema marca o agendamento como Cancelado e libera o horário.

### Cenário 5 — Duração do serviço

- Dado um serviço de 60 minutos e fechamento às 19:00,
- quando o cliente consultar os horários,
- então o sistema oferece apenas inícios em que os 60 minutos cabem antes do fechamento e não cruzam outro agendamento Agendado daquele profissional.

### Cenário 6 — Data ou horário passado

- Dado o relógio local do navegador,
- quando o cliente tentar reservar uma data ou um horário que já passou,
- então o sistema não oferece nem grava essa reserva.

### Cenário 7 — Itens inativos

- Dado um serviço ou um profissional inativo,
- quando o cliente iniciar uma nova reserva,
- então esse item não aparece na escolha.
- Agendamentos já criados continuam mostrando o nome do serviço e do profissional.

## 18. Dados iniciais para demonstração

Gravados no primeiro acesso. O dono pode editar nome, duração, preço e status. Os identificadores abaixo são exemplos estáveis para o protótipo.

### Serviços

| ID | Nome | Duração | Preço | Status |
| --- | --- | --- | --- | --- |
| svc-corte-masculino | Corte Masculino | 30 min | R$ 45 | Ativo |
| svc-barba | Barba | 30 min | R$ 30 | Ativo |
| svc-corte-barba | Corte + Barba | 60 min | R$ 70 | Ativo |
| svc-sobrancelha | Sobrancelha | 30 min | R$ 20 | Ativo |
| svc-pigmentacao | Pigmentação | 30 min | R$ 50 | Ativo |

### Profissionais

| ID | Nome | Status |
| --- | --- | --- |
| pro-joao | João | Ativo |
| pro-carlos | Carlos | Ativo |
| pro-pedro | Pedro | Ativo |

### Acesso e expediente

- Senha administrativa: `1234`
- Intervalo da grade: 30 minutos
- Segunda a sexta: 09:00 às 19:00
- Sábado: 08:00 às 17:00
- Domingo: fechado

Não há agendamentos de demonstração. A agenda começa vazia.

## 19. Limitações conhecidas do MVP

- Os dados existem em um único navegador. Outro celular ou outro computador não vê a mesma agenda.
- Não há sincronização entre aparelhos.
- A senha e os dados ficam sem criptografia.
- Quem abre as ferramentas do navegador lê e altera o LocalStorage.
- Limpar o armazenamento do site apaga serviços, profissionais, agenda e expediente.
- O cliente não agenda à distância pelo próprio celular.
- O MVP não envia mensagem de alerta do agendamento.
- O MVP não notifica, na segunda-feira, os horários livres da semana.
- A senha padrão não tem recuperação.
- Cancelado e Concluído não podem ser reabertos.

## 20. Itens fora do escopo

Não entram no MVP:

- Agendamento remoto no celular do cliente
- Separação de frontend e backend
- Dashboard financeiro, receitas, despesas e estoque
- Relatórios e comissões
- Pagamento online opcional
- Pacote mensal com descontos
- Mensagem de alerta do agendamento por WhatsApp, SMS ou notificação
- Aviso de horários livres toda segunda-feira
- Aplicativo nativo
- Login de cliente
- Calendário compartilhado online
- Multiunidade
- Exclusão definitiva de serviço ou profissional

## 21. Evoluções futuras (V2)

Estas evoluções fazem parte do produto e ficam fora do MVP. O protótipo local continua com LocalStorage, senha simples e reserva no navegador da barbearia. A V2 leva a mesma agenda para o celular do cliente e para a operação do dono, preservando a interface e os módulos de negócio.

### 21.1 Agendamento remoto

O cliente agenda no próprio celular, de onde estiver. O fluxo é o mesmo do MVP: serviço, profissional, data, horário, nome, telefone e observação. As regras de expediente, duração, horário passado e conflito do profissional continuam valendo. A agenda do dono e a do cliente passam a ser a mesma, atualizada pela API.

### 21.2 Separação de frontend e backend

O frontend e o backend ficam separados. A interface e os módulos de negócio permanecem. A camada de persistência troca o LocalStorage por chamadas à API. Telas, fluxo do cliente e fluxo do dono não são reescritos por causa dessa troca.

O backend passa a guardar serviços, profissionais, agendamentos, expediente e as demais informações da V2.

### 21.3 Dashboard financeiro, receitas, despesas e estoque

O dono passa a ter um dashboard financeiro da barbearia, com:

- Gestão de receitas
- Gestão de despesas
- Gestão de estoque

O dashboard resume a situação do período. Receita, despesa e estoque são cadastros do dono. Essa área fica na administração e não aparece para o cliente.

### 21.4 Relatórios e comissões

O dono consulta relatórios da operação e gere as comissões dos profissionais. Os relatórios usam os agendamentos, os pagamentos e o movimento financeiro. A comissão é configurada pelo dono e associada ao profissional.

### 21.5 Pagamento online opcional

O cliente pode pagar online ao confirmar o agendamento, se quiser. A reserva também pode ser concluída sem pagamento. O pagamento online não é obrigatório para o horário existir.

### 21.6 Pacote mensal com descontos

O dono cadastra pacotes mensais com desconto em relação aos serviços avulsos. Cada pacote informa o que inclui, o preço e o desconto. O cliente pode aderir a um pacote e usar esse benefício nos agendamentos do período.

### 21.7 WhatsApp, SMS e notificações

O sistema integra WhatsApp, SMS e notificações para avisos ligados à agenda, como confirmação, alerta e cancelamento.

O alerta de agendamento avisa o cliente sobre a reserva que ele já confirmou, com serviço, profissional, data e horário. O objetivo é reduzir horário esquecido. O MVP não envia essa mensagem.

### 21.8 Aplicativo nativo

A barbearia pode oferecer um aplicativo nativo para o cliente agendar e acompanhar horários, e para o dono operar a agenda. O aplicativo usa o mesmo backend e as mesmas regras da versão web.

Toda segunda-feira, o aplicativo notifica os clientes com os horários ainda livres daquela semana. A lista sai da agenda única, já descontados os horários ocupados, o expediente e a duração dos serviços.

### 21.9 Login de cliente e calendário compartilhado online

O cliente pode criar conta e entrar para ver e acompanhar os próprios agendamentos. O telefone continua identificando a reserva.

O calendário fica compartilhado online. Dono e profissionais enxergam a mesma agenda em aparelhos diferentes, com os horários ocupados e livres atualizados pela API.

### Outras evoluções

- Multiunidade, se a barbearia passar a operar mais de um endereço.
- Criptografia e armazenamento seguro da senha no lugar da senha local do protótipo.
- Envio de e-mail, junto das notificações da V2.

## 22. Fechamento

Documento fechado em 30 de novembro de 2026, versão 1.1. Esta é a baseline de implementação.

A agenda é única desde o MVP. A mensagem de alerta do agendamento e o aviso de horários livres, toda segunda-feira, ficam na seção 21.

A entrega do MVP contém:

- os fluxos do cliente e do dono
- os requisitos RF01 a RF12 e RNF01 a RNF08
- a persistência nas quatro chaves do LocalStorage
- os dados de demonstração da seção 18
- o aceite pelos cenários 1 a 7

A seção 21 não entra nesta implementação. Mudança de escopo do MVP pede uma nova versão deste documento.
