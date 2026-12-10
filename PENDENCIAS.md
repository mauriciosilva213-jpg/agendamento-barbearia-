# Pendências do projeto

## Documentos legais (Termos de Uso e Política de Privacidade)

- [x] Rotina técnica de retenção de 30 dias (cron `/api/cron/retencao-lgpd` + limpeza local no painel de clientes).
- [ ] **Endereço eletrônico da plataforma**: ainda não definido. Substituir os placeholders abaixo pelo endereço real quando existir.
  - `app/termos/page.tsx`: seção 6 (`[endereço eletrônico da plataforma]`) e rodapé.
  - `app/privacidade/page.tsx`: seção 1 (`[XXXXXXXXXX — inserir endereço eletrônico]`) e seção 8.
- [ ] Confirmar a data "Atualizado em 13/12/2026" dos Termos de Uso (`app/termos/page.tsx`).
- [ ] Decidir quando trocar `DOCUMENTOS_LEGAIS_PUBLICADOS` para `true` em `services/cadastro.ts`, que remove o aviso de documentos pendentes do cadastro.
