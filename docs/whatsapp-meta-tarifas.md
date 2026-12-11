# Validação operacional — Tarifas WhatsApp (Meta)

**Status:** validado e **aprovado comercialmente** em 10/12/2026.  
**Fonte oficial (sempre prevalece):** [Pricing on the WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) · [Preços (pt-BR)](https://whatsappbusiness.com/pt-br/products/platform-pricing/)

## Decisão comercial (fechada)

1. Assinatura BarberGold e fatura Meta **permanecem separadas** (já na cláusula das páginas de planos).
2. Pro (400) e Premium (800) seguem viáveis para o projeto: a Meta não consome a margem do plano.
3. Posicionamento de venda: Pro/Premium = **agenda + automação operacional** (templates de **utilidade**).
4. Campanhas / convites promocionais = uso avançado; custo Meta tende a ser **marketing** (bem maior) — avisar o negócio.
5. Não publicar valores de tarifa Meta como preço BarberGold no site; só cláusula + links oficiais.
6. Próximos reforços de produto (quando priorizar): enforçar cota 0/400/800 e travar lembretes/confirmações como utilidade.

> BarberGold **não cobra** e **não define** as tarifas da Meta. A assinatura BarberGold e a fatura Meta são contas separadas. Valores abaixo são só referência operacional e podem mudar no calendário de preços da Meta.

## Regras que importam na operação

1. Cobrança **por mensagem entregue** (não por envio falho), desde 1º/jul/2025.
2. Fatores: **categoria** da mensagem + **país do destinatário** (código de chamada).
3. Categorias usadas no Cloud API: marketing, utilidade (utility), autenticação, serviço (+ Meta Business Agent, se usado).
4. Brasil (+55) tem cartão próprio; contas elegíveis podem faturar em **BRL** (localização de billing Brasil).
5. **1.000 mensagens de serviço gratuitas/mês por número** de negócio (tier mensal; não acumula) — regra vigente na documentação Meta a partir de 1º/out/2026 no fuso da conta.
6. Janela de **free entry point** (anúncio clique-para-WhatsApp / CTA da Página): mensagens marketing/utilidade/autenticação/serviço podem ficar isentas enquanto a janela estiver aberta; Agent da Meta continua cobrado.
7. Utilidade e autenticação têm **faixas de volume** (desconto por volume mensal no portfólio).

## Referência Brasil (lista, vigência citada pela Meta: 1º/out/2026)

Valores de lista em BRL reportados a partir das planilhas oficiais da Meta (e consolidados por fontes que citam essas planilhas). **Revalidar sempre na página oficial antes de orçar cliente.**

| Categoria | Uso típico BarberGold | Lista BR (referência) |
| --- | --- | --- |
| Utilidade | Lembrete de horário, confirmação, status do atendimento | ~ R$ 0,035 / msg entregue |
| Autenticação | OTP / verificação (se houver) | ~ R$ 0,035 / msg entregue |
| Serviço | Resposta livre na janela de 24h (não-template) | ~ R$ 0,035 após o free tier de 1.000/mês/número |
| Marketing | Convite de retorno promocional, campanha, promoção | ~ R$ 0,3217 / msg entregue |

USD de lista (conta em dólar): marketing ~ US$ 0,0625; utilidade/autenticação/serviço ~ US$ 0,0068.

### Estimativa operacional com as cotas BarberGold (só utilidade)

Se **todas** as mensagens automáticas forem templates de **utilidade** aprovados e entregues no Brasil, na lista ~ R$ 0,035:

| Plano | Cota automática BarberGold | Custo Meta estimado (só utilidade) |
| --- | --- | --- |
| Gold Start | 0 (só manuais / wa.me) | R$ 0 via Cloud API |
| Gold Pro | até 400 / mês | ~ R$ 14,00 |
| Gold Premium | até 800 / mês | ~ R$ 28,00 |

Se a mesma cota for enviada como **marketing**:

| Plano | Cota | Custo Meta estimado (só marketing @ ~ R$ 0,3217) |
| --- | --- | --- |
| Gold Pro | 400 | ~ R$ 128,68 |
| Gold Premium | 800 | ~ R$ 257,36 |

**Conclusão operacional:** o custo Meta da barbearia depende muito mais da **categoria do template** do que da cota BarberGold. Lembretes/confirmações devem permanecer em **utilidade**; campanhas e reengajamento promocional vão para **marketing** (bem mais caro).

## Mapeamento BarberGold → categoria Meta (orientação)

| Fluxo no produto | Canal | Categoria Meta alvo | Observação |
| --- | --- | --- | --- |
| Lembrete automático de agendamento | Cloud API / template | Utilidade | Não misturar oferta/promoção no texto |
| Confirmação / reagendamento operacional | Cloud API / template | Utilidade | Idem |
| Convite de retorno com oferta/promoção | Cloud API / template | Marketing | Custo ~9× utilidade na lista BR |
| Campanhas / divulgação promocional | Cloud API / template | Marketing | Fora do “essencial” operacional |
| Envio manual via wa.me (aba Enviar) | App WhatsApp do celular | Fora da Cloud API | Não gera tarifa Cloud API; não consome cota automática |
| Resposta na conversa (janela 24h) | Não-template | Serviço | Usa free tier de 1.000/mês/número |

## Checklist de go-live por barbearia

- [ ] Conta WhatsApp Business Platform (Meta) **da própria barbearia**
- [ ] Forma de pagamento válida no **Billing Hub** da Meta
- [ ] Preferir Messaging account em **BRL** quando elegível (Sold-To Brasil)
- [ ] Templates de lembrete/confirmação criados e aprovados como **utilidade**
- [ ] Templates promocionais (se houver) separados como **marketing**
- [ ] `WHATSAPP_TOKEN` / `PHONE_NUMBER_ID` (ou webhook) no ambiente
- [ ] `CRON_SECRET` configurado para disparos
- [ ] Notificações da barbearia ativadas no BarberGold
- [ ] Barbearia ciente: cota do plano ≠ fatura Meta; fatura Meta é por mensagem **entregue**

## O que NÃO fazer no site comercial

- Não publicar valores de tarifa Meta como preço BarberGold
- Não afirmar que a assinatura BarberGold inclui o pagamento das tarifas Meta
- Não inventar “pacote Meta” embutido no plano

Nas páginas `/planos` e `/para-barbearias#tarifas-whatsapp` manter a cláusula + link oficial para a tabela vigente.

## Revalidação

Reconsultar a documentação Meta a cada mudança de calendário de preços (atualizações anunciadas com antecedência; há atualização citada para **1º/jan/2027** em alguns mercados). Atualizar este arquivo e a data de status após cada checagem.
