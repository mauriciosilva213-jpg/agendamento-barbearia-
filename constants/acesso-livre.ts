import type { IdPlanoAssinatura } from '@/utils/planos-assinatura'

/**
 * Fase comercial sem cobrança automatizada.
 * Com true: painel não bloqueia por fim de teste, recursos do plano liberado
 * ficam ativos e o cadastro não exige confirmação manual de pagamento.
 * Volte para false quando o gateway de pagamento estiver em produção.
 */
export const ACESSO_LIVRE_SEM_COBRANCA = true

/** Plano cujos recursos ficam liberados enquanto ACESSO_LIVRE_SEM_COBRANCA for true. */
export const PLANO_ACESSO_LIVRE_ID: IdPlanoAssinatura = 'profissional'
