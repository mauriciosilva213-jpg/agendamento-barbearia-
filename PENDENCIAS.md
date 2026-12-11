# Pendências do projeto

## Fora da oferta atual (oculto)

- [x] **Clube de assinaturas** retirado do menu, permissões, carrossel e tutoriais — não faz parte dos planos oferecidos.

## WhatsApp / Meta (tarifas)

- [x] Cláusula comercial “Tarifas do WhatsApp” em `/planos` e `/para-barbearias`.
- [x] Links oficiais da tabela Meta nas páginas de planos (sem valores inventados no site).
- [x] Validação operacional interna em `docs/whatsapp-meta-tarifas.md` (categorias, checklist, estimativa BR).
- [x] Decisão comercial: Pro/Premium viáveis com Meta à parte; operacional = utilidade; marketing = custo maior (avisar).
- [ ] Enforçar cota automática do plano (0 / 400 / 800) no envio via Cloud API.
- [ ] Garantir templates de lembrete/confirmação aprovados como **utilidade** (evitar marketing por engano).
- [ ] Revalidar planilha BRL da Meta após 1º/jan/2027 (calendário de preços).

## Acesso e cobrança

- [x] Fase sem cobrança: `ACESSO_LIVRE_SEM_COBRANCA` libera painel e recursos do Gold Premium sem pagamento.
- [x] Gold Start comercial: R$ 29,90 para 1 barbeiro (sugestão automática quando há só 1 profissional).
- [ ] Quando for cobrar de verdade: desligar o flag e ligar gateway (Mercado Pago/Asaas) com webhook de liberação automática.

## Documentos legais (Termos de Uso e Política de Privacidade)

- [x] Rotina técnica de retenção de 30 dias (cron `/api/cron/retencao-lgpd` + limpeza local no painel de clientes).
- [x] **URL pública:** `https://barbergold.supplymasteracademy.com.br` (`constants/site.ts`, Termos e Privacidade).
- [x] Domínio apontado na Vercel (`barbergold.supplymasteracademy.com.br`).
- [x] Confirmar a data "Atualizado em 13/12/2026" dos Termos de Uso (`app/termos/page.tsx`).
- [x] Resolver `[PREENCHER]` da Política de Privacidade (versão operacional 11/12/2026).
- [x] `DOCUMENTOS_LEGAIS_PUBLICADOS = true` em `services/cadastro.ts`.
- [ ] Confirmar `NEXT_PUBLIC_APP_URL` em produção na Vercel = `https://barbergold.supplymasteracademy.com.br`.
