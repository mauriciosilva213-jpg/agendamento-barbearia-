import { chaveStorageDaBarbearia } from '@/lib/tenant'

export type RegimeTributario = 'mei' | 'simples' | 'lucro-presumido' | 'outro'
export type TipoNotaFiscal = 'NFS-e' | 'NFC-e'

export type CadastroFiscalBarbearia = {
  razaoSocial: string
  nomeFantasia: string
  cnpj: string
  inscricaoMunicipal: string
  inscricaoEstadual: string
  regime: RegimeTributario
  municipio: string
  uf: string
  codigoIbge: string
  codigoServico: string
  enderecoFiscal: string
  emailFinanceiro: string
  observacoes: string
  atualizadoEm: string | null
}

export type NotaFiscalManual = {
  id: string
  tipo: TipoNotaFiscal
  numero: string
  serie: string
  data: string
  valor: number
  cliente: string
  documentoTomador: string
  chaveOuLink: string
  observacao: string
  origem: 'manual'
  criadoEm: string
}

export type ItemChecklistFiscal = {
  id: string
  rotulo: string
  ok: boolean
  detalhe?: string
  proximaEtapa?: boolean
}

export const CHAVE_CADASTRO_FISCAL = 'barbergold-cadastro-fiscal'
export const CHAVE_HISTORICO_NOTAS = 'barbergold-historico-notas-fiscais'
export const EVENTO_NOTAS_FISCAIS = 'barbergold-notas-fiscais'

export const REGIMES_TRIBUTARIOS: { id: RegimeTributario; rotulo: string }[] = [
  { id: 'mei', rotulo: 'MEI' },
  { id: 'simples', rotulo: 'Simples Nacional' },
  { id: 'lucro-presumido', rotulo: 'Lucro presumido' },
  { id: 'outro', rotulo: 'Outro' },
]

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // ignora
  }
}

function disparar(barbeariaId: string) {
  try {
    window.dispatchEvent(
      new CustomEvent(EVENTO_NOTAS_FISCAIS, { detail: { barbeariaId } }),
    )
  } catch {
    // ignora
  }
}

export function cadastroFiscalVazio(): CadastroFiscalBarbearia {
  return {
    razaoSocial: '',
    nomeFantasia: '',
    cnpj: '',
    inscricaoMunicipal: '',
    inscricaoEstadual: '',
    regime: 'simples',
    municipio: '',
    uf: '',
    codigoIbge: '',
    codigoServico: '',
    enderecoFiscal: '',
    emailFinanceiro: '',
    observacoes: '',
    atualizadoEm: null,
  }
}

export function apenasDigitosDocumento(valor: string): string {
  return valor.replace(/\D/g, '')
}

export function cnpjValido(valor: string): boolean {
  return apenasDigitosDocumento(valor).length === 14
}

export function lerCadastroFiscal(barbeariaId: string): CadastroFiscalBarbearia {
  if (typeof window === 'undefined') return cadastroFiscalVazio()
  const chave = chaveStorageDaBarbearia(CHAVE_CADASTRO_FISCAL, barbeariaId)
  const salvo = lerJson<Partial<CadastroFiscalBarbearia>>(chave, {})
  return {
    ...cadastroFiscalVazio(),
    ...salvo,
    regime: REGIMES_TRIBUTARIOS.some((item) => item.id === salvo.regime)
      ? (salvo.regime as RegimeTributario)
      : 'simples',
  }
}

export function gravarCadastroFiscal(
  barbeariaId: string,
  cadastro: CadastroFiscalBarbearia,
): CadastroFiscalBarbearia {
  const proximo: CadastroFiscalBarbearia = {
    ...cadastro,
    razaoSocial: cadastro.razaoSocial.trim(),
    nomeFantasia: cadastro.nomeFantasia.trim(),
    cnpj: apenasDigitosDocumento(cadastro.cnpj),
    inscricaoMunicipal: cadastro.inscricaoMunicipal.trim(),
    inscricaoEstadual: cadastro.inscricaoEstadual.trim(),
    municipio: cadastro.municipio.trim(),
    uf: cadastro.uf.trim().toUpperCase().slice(0, 2),
    codigoIbge: cadastro.codigoIbge.trim(),
    codigoServico: cadastro.codigoServico.trim(),
    enderecoFiscal: cadastro.enderecoFiscal.trim(),
    emailFinanceiro: cadastro.emailFinanceiro.trim().toLowerCase(),
    observacoes: cadastro.observacoes.trim(),
    atualizadoEm: new Date().toISOString(),
  }
  const chave = chaveStorageDaBarbearia(CHAVE_CADASTRO_FISCAL, barbeariaId)
  gravarJson(chave, proximo)
  disparar(barbeariaId)
  return proximo
}

export function montarChecklistFiscal(entrada: {
  cadastro: CadastroFiscalBarbearia
  assinaturaAtiva: boolean
}): ItemChecklistFiscal[] {
  const { cadastro, assinaturaAtiva } = entrada
  return [
    {
      id: 'cnpj',
      rotulo: 'CNPJ válido (14 dígitos)',
      ok: cnpjValido(cadastro.cnpj),
      detalhe: cnpjValido(cadastro.cnpj) ? undefined : 'Informe o CNPJ no cadastro fiscal.',
    },
    {
      id: 'im',
      rotulo: 'Inscrição municipal',
      ok: Boolean(cadastro.inscricaoMunicipal.trim()),
    },
    {
      id: 'municipio',
      rotulo: 'Município e UF',
      ok: Boolean(cadastro.municipio.trim() && cadastro.uf.trim().length === 2),
    },
    {
      id: 'servico',
      rotulo: 'Código do serviço municipal / LC 116',
      ok: Boolean(cadastro.codigoServico.trim()),
    },
    {
      id: 'endereco',
      rotulo: 'Endereço fiscal',
      ok: Boolean(cadastro.enderecoFiscal.trim()),
    },
    {
      id: 'assinatura',
      rotulo: 'Assinatura ativa',
      ok: assinaturaAtiva,
      detalhe: assinaturaAtiva ? undefined : 'Ative um plano para liberar notas no painel.',
    },
    {
      id: 'provedor',
      rotulo: 'Provedor / token Focus NFe',
      ok: false,
      proximaEtapa: true,
      detalhe: 'Próxima etapa — emissão automática com credenciais no servidor.',
    },
  ]
}

export function checklistProntoParaCadastro(itens: ItemChecklistFiscal[]): boolean {
  return itens.filter((item) => !item.proximaEtapa).every((item) => item.ok)
}

export function lerHistoricoNotas(barbeariaId: string): NotaFiscalManual[] {
  if (typeof window === 'undefined') return []
  const chave = chaveStorageDaBarbearia(CHAVE_HISTORICO_NOTAS, barbeariaId)
  const lista = lerJson<NotaFiscalManual[]>(chave, [])
  return lista
    .filter((item) => item && typeof item.id === 'string')
    .map((item) => ({
      ...item,
      tipo: item.tipo === 'NFC-e' ? ('NFC-e' as const) : ('NFS-e' as const),
      valor: Math.abs(Number(item.valor) || 0),
      origem: 'manual' as const,
    }))
    .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm))
}

export function gravarHistoricoNotas(barbeariaId: string, notas: NotaFiscalManual[]) {
  const chave = chaveStorageDaBarbearia(CHAVE_HISTORICO_NOTAS, barbeariaId)
  gravarJson(chave, notas)
  disparar(barbeariaId)
}

export function criarNotaFiscalManual(
  barbeariaId: string,
  entrada: {
    tipo: TipoNotaFiscal
    numero: string
    serie?: string
    data: string
    valor: number
    cliente: string
    documentoTomador?: string
    chaveOuLink?: string
    observacao?: string
  },
): NotaFiscalManual {
  const nota: NotaFiscalManual = {
    id: `nf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tipo: entrada.tipo,
    numero: entrada.numero.trim(),
    serie: (entrada.serie ?? '').trim(),
    data: entrada.data,
    valor: Math.abs(Number(entrada.valor) || 0),
    cliente: entrada.cliente.trim(),
    documentoTomador: apenasDigitosDocumento(entrada.documentoTomador ?? ''),
    chaveOuLink: (entrada.chaveOuLink ?? '').trim(),
    observacao: (entrada.observacao ?? '').trim(),
    origem: 'manual',
    criadoEm: new Date().toISOString(),
  }
  gravarHistoricoNotas(barbeariaId, [nota, ...lerHistoricoNotas(barbeariaId)])
  return nota
}

export function removerNotaFiscalManual(barbeariaId: string, id: string) {
  gravarHistoricoNotas(
    barbeariaId,
    lerHistoricoNotas(barbeariaId).filter((item) => item.id !== id),
  )
}

export function filtrarHistoricoNotas(
  notas: NotaFiscalManual[],
  filtros: { inicio?: string; fim?: string; tipo?: TipoNotaFiscal | 'todos' },
): NotaFiscalManual[] {
  return notas.filter((item) => {
    if (filtros.tipo && filtros.tipo !== 'todos' && item.tipo !== filtros.tipo) return false
    if (filtros.inicio && item.data < filtros.inicio) return false
    if (filtros.fim && item.data > filtros.fim) return false
    return true
  })
}

export function csvHistoricoNotas(notas: NotaFiscalManual[]): string {
  const cabecalho = [
    'Tipo',
    'Numero',
    'Serie',
    'Data',
    'Valor',
    'Cliente',
    'Documento',
    'ChaveOuLink',
    'Observacao',
  ]
  const linhas = notas.map((item) =>
    [
      item.tipo,
      item.numero,
      item.serie,
      item.data,
      item.valor.toFixed(2).replace('.', ','),
      item.cliente,
      item.documentoTomador,
      item.chaveOuLink,
      item.observacao,
    ]
      .map((campo) => `"${String(campo).replace(/"/g, '""')}"`)
      .join(';'),
  )
  return `\uFEFF${[cabecalho.join(';'), ...linhas].join('\r\n')}`
}
