import {
  ACESSO_LIVRE_SEM_COBRANCA,
  PLANO_ACESSO_LIVRE_ID,
} from '@/constants/acesso-livre'
import {
  calcularProgressoTeste,
  lerAssinaturaPaga,
} from '@/utils/assinatura-teste'

export type IdPlanoAssinatura = 'starter' | 'essencial' | 'profissional' | 'empresarial'

export interface DefinicaoPlano {
  id: IdPlanoAssinatura
  nome: string
  precoMensalCheio: number
  publico: string
  /** Selo comercial no card (ex.: Comece aqui). */
  tag?: string
  profissionais: number
  unidades: number
  gestaoEquipeComissao: boolean
  /** Cadastro fiscal, checklist e histórico de notas no painel. */
  notasFiscais: boolean
  /** Estoque e venda de produtos. */
  estoque: boolean
  /** Pacotes, vouchers, cupons, campanhas, fidelidade, Instagram e integrações. */
  marketingAvancado: boolean
  /** Cota mensal de mensagens automáticas WhatsApp (0 = só manuais). */
  maxMensagensWhatsapp: number
  destaque?: boolean
  /**
   * Fora da vitrine e da contratação enquanto for false.
   * O cadastro permanece para reabrir a oferta sem recriar o plano.
   */
  publicado?: boolean
  beneficios: string[]
}

/**
 * Ordem comercial: Gold Start → Gold Pro → Gold Premium → Empresarial
 */
export const PLANOS_ASSINATURA: DefinicaoPlano[] = [
  {
    id: 'starter',
    nome: 'Gold Start',
    precoMensalCheio: 29.9,
    publico: 'Para quem atende sozinho — 1 barbeiro',
    tag: 'Comece aqui',
    profissionais: 1,
    unidades: 1,
    gestaoEquipeComissao: false,
    notasFiscais: false,
    estoque: false,
    marketingAvancado: false,
    maxMensagensWhatsapp: 0,
    beneficios: [
      'Ideal para 1 barbeiro no cadastro de serviços e agenda',
      'Agendamentos ilimitados com bloqueio de conflitos',
      'Página de agendamento personalizada',
      'Cadastro de serviços, preços, duração e expediente',
      'Agenda, status dos atendimentos e reagendamento',
      'Cadastro e histórico básico de clientes',
      'Caixa do dia e fechamento financeiro',
      'Lembretes manuais para os clientes',
    ],
  },
  {
    id: 'essencial',
    nome: 'Gold Pro',
    precoMensalCheio: 79.9,
    publico: 'Para barbearias em crescimento e equipes',
    tag: 'Mais escolhido',
    profissionais: 3,
    unidades: 1,
    gestaoEquipeComissao: true,
    notasFiscais: false,
    estoque: true,
    marketingAvancado: false,
    maxMensagensWhatsapp: 400,
    destaque: true,
    beneficios: [
      'Tudo do Gold Start',
      'Acessos para gestor, recepção e profissionais',
      'Agenda individual por profissional',
      'Comissões, acertos e repasses da equipe',
      'Financeiro completo: contas, movimentações, saldos e relatórios em PDF',
      'Estoque e venda de produtos',
      'Até 400 mensagens automáticas pelo WhatsApp por mês (tarifas Meta à parte)',
      'Clientes: aniversários, retornos, avaliações e clientes inativos',
    ],
  },
  {
    id: 'profissional',
    nome: 'Gold Premium',
    precoMensalCheio: 99.9,
    publico: 'Para operações maiores e foco em fidelização',
    tag: 'Gestão avançada',
    profissionais: 5,
    unidades: 2,
    gestaoEquipeComissao: true,
    notasFiscais: true,
    estoque: true,
    marketingAvancado: true,
    maxMensagensWhatsapp: 800,
    beneficios: [
      'Tudo do Gold Pro',
      'Até 2 unidades',
      'Marketing avançado: pacotes, vale-presentes, cupons e promoções',
      'Campanhas e programa de fidelidade',
      'Até 800 mensagens automáticas pelo WhatsApp por mês (tarifas Meta à parte)',
      'Painel fiscal, checklist e histórico de notas',
      'Configurações e integrações avançadas',
    ],
  },
  {
    id: 'empresarial',
    nome: 'Empresarial',
    precoMensalCheio: 299,
    publico: 'Para redes maiores',
    profissionais: 20,
    unidades: 3,
    gestaoEquipeComissao: true,
    notasFiscais: true,
    estoque: true,
    marketingAvancado: true,
    maxMensagensWhatsapp: 2000,
    publicado: false,
    beneficios: [
      'Tudo do Gold Premium',
      'Até 3 unidades',
      'Até 20 profissionais',
      'Até 2000 mensagens automáticas pelo WhatsApp por mês (tarifas Meta à parte)',
      'Suporte dedicado',
    ],
  },
]

/** Abas do Financeiro que exigem gestão de equipe e comissão. */
export const ABAS_GESTAO_EQUIPE_COMISSAO = [
  'acerto-equipe',
  'comissionamento',
  'metas',
] as const

export type AbaGestaoEquipeComissao = (typeof ABAS_GESTAO_EQUIPE_COMISSAO)[number]

export const SECOES_MARKETING_AVANCADO = [
  'pacotes',
  'vouchers',
  'fidelidade',
  'cupons',
  'promocoes',
  'campanhas',
  'instagram',
  'integracoes',
] as const

export interface EntitlementsPlano {
  planoId: IdPlanoAssinatura | null
  planoNome: string | null
  pago: boolean
  emTeste: boolean
  maxProfissionais: number
  gestaoEquipeComissao: boolean
  notasFiscais: boolean
  estoque: boolean
  marketingAvancado: boolean
  maxMensagensWhatsapp: number
  maxUnidades: number
}

export function normalizarIdPlano(valor?: string | null): IdPlanoAssinatura | null {
  if (!valor) return null
  const id = valor.trim().toLowerCase()
  if (id === 'basico') return 'starter'
  return PLANOS_ASSINATURA.some((plano) => plano.id === id)
    ? (id as IdPlanoAssinatura)
    : null
}

export function obterDefinicaoPlano(id?: string | null): DefinicaoPlano | null {
  const normalizado = normalizarIdPlano(id)
  if (!normalizado) return null
  return PLANOS_ASSINATURA.find((plano) => plano.id === normalizado) ?? null
}

/** Sugere o menor plano que comporta a quantidade atual de profissionais. */
export function sugerirPlanoPorQuantidadeProfissionais(
  quantidade: number,
): IdPlanoAssinatura {
  const qtd = Math.max(0, Math.floor(quantidade))
  // 1 barbeiro → Gold Start (R$ 29,90); equipe maior sobe de plano.
  if (qtd <= 1) return 'starter'
  if (qtd <= 3) return 'essencial'
  if (qtd <= 5) return 'profissional'
  const empresarial = PLANOS_ASSINATURA.find((plano) => plano.id === 'empresarial')
  if (empresarial?.publicado !== false) return 'empresarial'
  return 'profissional'
}

export function obterEntitlementsPlano(
  barbeariaId: string,
  dataCadastro?: string | null,
): EntitlementsPlano {
  if (ACESSO_LIVRE_SEM_COBRANCA) {
    const plano =
      obterDefinicaoPlano(PLANO_ACESSO_LIVRE_ID) ??
      obterDefinicaoPlano('profissional') ??
      PLANOS_ASSINATURA[2]
    return {
      planoId: plano.id,
      planoNome: plano.nome,
      pago: true,
      emTeste: false,
      maxProfissionais: plano.profissionais,
      gestaoEquipeComissao: plano.gestaoEquipeComissao,
      notasFiscais: plano.notasFiscais,
      estoque: plano.estoque,
      marketingAvancado: plano.marketingAvancado,
      maxMensagensWhatsapp: plano.maxMensagensWhatsapp,
      maxUnidades: plano.unidades,
    }
  }

  const assinatura = lerAssinaturaPaga(barbeariaId)
  if (assinatura) {
    const plano =
      obterDefinicaoPlano(assinatura.planoId) ??
      obterDefinicaoPlano('essencial') ??
      PLANOS_ASSINATURA[1]
    return {
      planoId: plano.id,
      planoNome: plano.nome,
      pago: true,
      emTeste: false,
      maxProfissionais: plano.profissionais,
      gestaoEquipeComissao: plano.gestaoEquipeComissao,
      notasFiscais: plano.notasFiscais,
      estoque: plano.estoque,
      marketingAvancado: plano.marketingAvancado,
      maxMensagensWhatsapp: plano.maxMensagensWhatsapp,
      maxUnidades: plano.unidades,
    }
  }

  const progresso = calcularProgressoTeste(dataCadastro, barbeariaId)
  if (!progresso.encerrado) {
    return {
      planoId: null,
      planoNome: null,
      pago: false,
      emTeste: true,
      maxProfissionais: Number.POSITIVE_INFINITY,
      gestaoEquipeComissao: true,
      notasFiscais: true,
      estoque: true,
      marketingAvancado: true,
      maxMensagensWhatsapp: Number.POSITIVE_INFINITY,
      maxUnidades: 2,
    }
  }

  return {
    planoId: null,
    planoNome: null,
    pago: false,
    emTeste: false,
    maxProfissionais: 0,
    gestaoEquipeComissao: false,
    notasFiscais: false,
    estoque: false,
    marketingAvancado: false,
    maxMensagensWhatsapp: 0,
    maxUnidades: 1,
  }
}

export function abaExigeGestaoEquipe(aba: string): boolean {
  return (ABAS_GESTAO_EQUIPE_COMISSAO as readonly string[]).includes(aba)
}

export function secaoExigeMarketingAvancado(secao: string): boolean {
  return (SECOES_MARKETING_AVANCADO as readonly string[]).includes(secao)
}

export function rotuloProfissionaisDoPlano(quantidade: number): string {
  if (quantidade === 1) return '1 profissional'
  if (quantidade === 2) return '2 profissionais'
  return `Até ${quantidade} profissionais`
}

export function mensagemLimiteProfissionais(
  max: number,
  planoNome?: string | null,
): string {
  const plano = planoNome ? `plano ${planoNome}` : 'seu plano atual'
  if (max <= 1) {
    return `O ${plano} inclui 1 profissional. Faça upgrade para cadastrar a equipe.`
  }
  return `O ${plano} permite até ${max} profissionais. Faça upgrade para adicionar mais.`
}
