import type { AbaGestaoFinanceiro, SecaoPainel } from '@/components/painel/casca-admin'
import type { PapelAdmin } from '@/models/tipos'

/** Rótulos comerciais dos papéis de acesso. */
export function rotuloPapelAdmin(papel: PapelAdmin): string {
  if (papel === 'dono') return 'Gestor'
  if (papel === 'gerente') return 'Gerente'
  if (papel === 'recepcao') return 'Recepção'
  return 'Profissional'
}

export const PAPEIS_ADMIN_OPCOES: { id: PapelAdmin; rotulo: string }[] = [
  { id: 'dono', rotulo: 'Gestor' },
  { id: 'gerente', rotulo: 'Gerente' },
  { id: 'recepcao', rotulo: 'Recepção' },
  { id: 'profissional', rotulo: 'Profissional' },
]

const SECOES_GESTOR: SecaoPainel[] = [
  'inicio',
  'agenda',
  'lista-espera',
  'terminal',
  'whatsapp',
  'instagram',
  'clientes',
  'financeiro',
  'agenda-online',
  'lembretes',
  'pacotes',
  'vouchers',
  'fidelidade',
  'cupons',
  'promocoes',
  'campanhas',
  'servicos',
  'equipe',
  'expediente',
  'salao-parceiro',
  'estoque',
  'relatorios',
  'auditoria-agenda',
  'meu-negocio',
  'assinatura',
  'integracoes',
  'ajuda',
]

const SECOES_RECEPCAO: SecaoPainel[] = [
  'inicio',
  'agenda',
  'lista-espera',
  'terminal',
  'whatsapp',
  'clientes',
  'lembretes',
  'estoque',
  'ajuda',
]

const SECOES_PROFISSIONAL: SecaoPainel[] = ['inicio', 'agenda', 'ajuda']

const FINANCEIRO_RECEPCAO: AbaGestaoFinanceiro[] = []

export function secoesPermitidas(papel: PapelAdmin): Set<SecaoPainel> {
  if (papel === 'dono' || papel === 'gerente') return new Set(SECOES_GESTOR)
  if (papel === 'recepcao') return new Set(SECOES_RECEPCAO)
  return new Set(SECOES_PROFISSIONAL)
}

export function podeAcessarSecao(papel: PapelAdmin, secao: SecaoPainel): boolean {
  return secoesPermitidas(papel).has(secao)
}

export function podeAcessarFinanceiro(papel: PapelAdmin): boolean {
  return papel === 'dono' || papel === 'gerente'
}

export function abasFinanceiroPermitidas(papel: PapelAdmin): AbaGestaoFinanceiro[] | 'todas' {
  if (papel === 'dono' || papel === 'gerente') return 'todas'
  return FINANCEIRO_RECEPCAO
}

export function podeGerenciarUsuarios(papel: PapelAdmin): boolean {
  return papel === 'dono' || papel === 'gerente'
}

export function podeVerComissoes(papel: PapelAdmin): boolean {
  return papel === 'dono' || papel === 'gerente'
}

/** Primeira seção válida quando o usuário cai numa rota bloqueada. */
export function secaoPadraoParaPapel(papel: PapelAdmin): SecaoPainel {
  const permitidas = secoesPermitidas(papel)
  if (permitidas.has('agenda')) return 'agenda'
  if (permitidas.has('inicio')) return 'inicio'
  return [...permitidas][0] ?? 'ajuda'
}
