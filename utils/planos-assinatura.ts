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
  profissionais: number
  unidades: number
  gestaoEquipeComissao: boolean
  destaque?: boolean
  beneficios: string[]
}

export const PLANOS_ASSINATURA: DefinicaoPlano[] = [
  {
    id: 'starter',
    nome: 'Starter',
    precoMensalCheio: 59,
    publico: 'Para quem está começando',
    profissionais: 1,
    unidades: 1,
    gestaoEquipeComissao: false,
    beneficios: [
      'Agenda online',
      'Controle financeiro',
      'Notas fiscais ilimitadas',
      'Mensagens automáticas',
    ],
  },
  {
    id: 'essencial',
    nome: 'Essencial',
    precoMensalCheio: 99,
    publico: 'Para equipes pequenas',
    profissionais: 5,
    unidades: 1,
    gestaoEquipeComissao: true,
    beneficios: [
      'Agenda online',
      'Controle financeiro',
      'Notas fiscais ilimitadas',
      'Gestão de equipe e comissão',
      'Mensagens automáticas ilimitadas',
    ],
  },
  {
    id: 'profissional',
    nome: 'Profissional',
    precoMensalCheio: 179,
    publico: 'Para crescer com previsibilidade',
    profissionais: 8,
    unidades: 1,
    gestaoEquipeComissao: true,
    destaque: true,
    beneficios: [
      'Agenda online',
      'Controle financeiro',
      'Mensagens automáticas ilimitadas',
      'Sinal via Mercado Pago',
      'Gestão de equipe e comissão',
      'Bot WhatsApp com IA',
      'Suporte prioritário',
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
    beneficios: [
      'Tudo do Profissional',
      'Até 3 unidades',
      'Até 20 profissionais',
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

export interface EntitlementsPlano {
  planoId: IdPlanoAssinatura | null
  planoNome: string | null
  pago: boolean
  emTeste: boolean
  maxProfissionais: number
  gestaoEquipeComissao: boolean
}

export function normalizarIdPlano(valor?: string | null): IdPlanoAssinatura | null {
  if (!valor) return null
  const id = valor.trim().toLowerCase()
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
  if (qtd <= 1) return 'starter'
  if (qtd <= 5) return 'essencial'
  if (qtd <= 8) return 'profissional'
  return 'empresarial'
}

export function obterEntitlementsPlano(
  barbeariaId: string,
  dataCadastro?: string | null,
): EntitlementsPlano {
  const assinatura = lerAssinaturaPaga(barbeariaId)
  if (assinatura) {
    const plano =
      obterDefinicaoPlano(assinatura.planoId) ??
      obterDefinicaoPlano('profissional') ??
      PLANOS_ASSINATURA[2]
    return {
      planoId: plano.id,
      planoNome: plano.nome,
      pago: true,
      emTeste: false,
      maxProfissionais: plano.profissionais,
      gestaoEquipeComissao: plano.gestaoEquipeComissao,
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
    }
  }

  return {
    planoId: null,
    planoNome: null,
    pago: false,
    emTeste: false,
    maxProfissionais: 0,
    gestaoEquipeComissao: false,
  }
}

export function abaExigeGestaoEquipe(aba: string): boolean {
  return (ABAS_GESTAO_EQUIPE_COMISSAO as readonly string[]).includes(aba)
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
