import { BARBEARIA_PADRAO } from '@/constants/barbearia'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { montarTextoLembreteManual } from '@/utils/lembretes-manuais'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'
import { dataLocal, dataParaDate, formatarDataCurta } from '@/utils/tempo'

export interface RegistroHistoricoCliente {
  id: string
  data: string
  horario: string
  servicoId: string
  servicoNome: string
  profissionalNome: string
  status: AgendamentoDetalhado['status']
}

export interface ClienteHistorico {
  telefone: string
  nome: string
  totalAgendamentos: number
  totalConcluidos: number
  ultimaData: string
  ultimoHorario: string
  ultimoServico: string
  ultimoServicoId: string
  ultimoProfissionalId: string
  ultimoProfissionalNome: string
  proximaDataSugerida: string
  historico: RegistroHistoricoCliente[]
}

export type OrigemCliente = 'Agendamento' | 'Cadastro' | 'Importação'
export type OrdenacaoClientes = 'ultima' | 'az' | 'mes'

export interface MetadadosCliente {
  email?: string
  etiquetas?: string[]
  origem?: OrigemCliente
  bloqueado?: boolean
  ativo?: boolean
  /** Data de nascimento no formato AAAA-MM-DD. */
  dataNascimento?: string
  genero?: 'nao-informado' | 'masculino' | 'feminino' | 'outro'
  cpf?: string
  cnpj?: string
  instagram?: string
  comoConheceu?: string
  observacoes?: string
  tipoTelefone?: string
  recebeEmailAgendamento?: boolean
  recebeSmsMarketing?: boolean
  recebeEmailMarketing?: boolean
  /** Opt-in para novidades e campanhas pelo WhatsApp. */
  recebeWhatsappNovidades?: boolean
}

export interface ClienteManual {
  telefone: string
  nome: string
  email?: string
  criadoEm: string
  origem?: OrigemCliente
  etiquetas?: string[]
  bloqueado?: boolean
  ativo?: boolean
  dataNascimento?: string
}

export interface ClienteListagem extends ClienteHistorico {
  email: string
  etiquetas: string[]
  origem: OrigemCliente
  bloqueado: boolean
  ativo: boolean
  manual: boolean
  dataNascimento: string | null
}

export type PeriodoAniversario = 'este-mes' | 'proximo-mes' | 'proximos-7-dias'
export type FaixaSumidos = '30-59' | '60-89' | '90+'
export type PeriodoRetorno = 15 | 30 | 60

export const CHAVE_CLIENTES_MANUAIS = 'barbergold-clientes-manuais'
export const CHAVE_CLIENTES_METADADOS = 'barbergold-clientes-metadados'
export const CHAVE_SERVICOS_RETORNO_IDEAL = 'barbergold-servicos-retorno-ideal'

export interface ServicoRetornoIdeal {
  id: string
  nome: string
}

export interface ClienteRetorno {
  telefone: string
  nome: string
  email: string
  dataUltimaVisita: string
  ultimoHorario: string
  servicoRetornoId: string
  servicoRetorno: string
  profissionalNome: string
  diasRetornoIdeal: number
  dataRetornoIdeal: string
}

export interface GrupoDuplicados {
  chave: string
  motivo: 'telefone' | 'nome'
  clientes: ClienteListagem[]
}

/** Soma dias a uma data local AAAA-MM-DD e devolve AAAA-MM-DD. */
export function somarDias(dataIso: string, dias: number): string {
  const [ano, mes, dia] = dataIso.split('-').map(Number)
  const data = new Date(ano, mes - 1, dia)
  data.setDate(data.getDate() + Math.max(1, Math.round(dias)))
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}

/**
 * Agrupa os agendamentos por telefone para formar a base/histórico de clientes
 * com nome, telefone, datas, horários e próxima data sugerida de retorno.
 */
export function construirHistoricoClientes(
  agenda: AgendamentoDetalhado[],
  diasRetorno = 7,
): ClienteHistorico[] {
  const mapa = new Map<string, AgendamentoDetalhado[]>()

  for (const item of agenda) {
    const chave = apenasDigitos(item.telefone)
    if (!chave) continue
    const lista = mapa.get(chave) ?? []
    lista.push(item)
    mapa.set(chave, lista)
  }

  const clientes: ClienteHistorico[] = []

  for (const [telefone, itens] of mapa.entries()) {
    const ordenados = [...itens].sort((a, b) =>
      `${b.data}T${b.horario}`.localeCompare(`${a.data}T${a.horario}`),
    )
    const ultimo = ordenados[0]
    const totalConcluidos = ordenados.filter((item) => item.status === 'Concluído').length

    clientes.push({
      telefone,
      nome: ultimo.clienteNome,
      totalAgendamentos: ordenados.length,
      totalConcluidos,
      ultimaData: ultimo.data,
      ultimoHorario: ultimo.horario,
      ultimoServico: ultimo.servicoNome,
      ultimoServicoId: ultimo.servicoId,
      ultimoProfissionalId: ultimo.profissionalId,
      ultimoProfissionalNome: ultimo.profissionalNome,
      proximaDataSugerida: somarDias(ultimo.data, diasRetorno),
      historico: ordenados.map((item) => ({
        id: item.id,
        data: item.data,
        horario: item.horario,
        servicoId: item.servicoId,
        servicoNome: item.servicoNome,
        profissionalNome: item.profissionalNome,
        status: item.status,
      })),
    })
  }

  return clientes.sort((a, b) =>
    `${b.ultimaData}T${b.ultimoHorario}`.localeCompare(`${a.ultimaData}T${a.ultimoHorario}`),
  )
}

export function montarMensagemConviteProximoCorte(
  entrada: {
    nome: string
    ultimoServico?: string
    ultimaData?: string
  },
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const primeiroNome = entrada.nome.trim().split(/\s+/)[0] || entrada.nome
  const servico = entrada.ultimoServico?.trim() || 'corte de cabelo'
  const quando = entrada.ultimaData ? ` (último em ${formatarDataCurta(entrada.ultimaData)})` : ''

  return (
    `Olá, ${primeiroNome}! Aqui é da ${nomeBarbearia}. ` +
    `Que tal agendar o seu próximo ${servico}${quando}?\n\n` +
    `Digite *1* para confirmar\n` +
    `Digite *2* para não confirmar`
  )
}

export function montarMensagemWhatsappRetorno(
  cliente: ClienteHistorico,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  return montarMensagemConviteProximoCorte(
    {
      nome: cliente.nome,
      ultimoServico: cliente.ultimoServico,
      ultimaData: cliente.ultimaData,
    },
    nomeBarbearia,
  )
}

export function gerarLinkWhatsapp(
  cliente: ClienteHistorico,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const digitos = apenasDigitos(cliente.telefone)
  const numeroComDdi = digitos.startsWith('55') ? digitos : `55${digitos}`
  const texto = encodeURIComponent(montarMensagemWhatsappRetorno(cliente, nomeBarbearia))
  return `https://wa.me/${numeroComDdi}?text=${texto}`
}

export function montarMensagemLembreteAgendamento(
  item: AgendamentoDetalhado,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
  barbeariaId?: string | null,
): string {
  if (typeof window !== 'undefined') {
    return montarTextoLembreteManual(item, nomeBarbearia, barbeariaId)
  }
  const dataBr = formatarDataCurta(item.data)
  return (
    `Olá, ${item.clienteNome}! Lembrete do seu agendamento na ${nomeBarbearia}:\n\n` +
    `Serviço: ${item.servicoNome}\n` +
    `Profissional: ${item.profissionalNome}\n` +
    `Data: ${dataBr} às ${item.horario}\n\n` +
    `Te esperamos!\n\n` +
    `Responda CONFIRMO para manter, CANCELAR para desmarcar ou REMARCAR para pedir outro horário.`
  )
}

export function gerarLinkWhatsappLembrete(
  item: AgendamentoDetalhado,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
  barbeariaId?: string | null,
): string {
  const digitos = apenasDigitos(item.telefone)
  const numeroComDdi = digitos.startsWith('55') ? digitos : `55${digitos}`
  const texto = encodeURIComponent(
    montarMensagemLembreteAgendamento(item, nomeBarbearia, barbeariaId),
  )
  return `https://wa.me/${numeroComDdi}?text=${texto}`
}

function escaparCsv(valor: string): string {
  if (/[;"\n\r]/.test(valor)) {
    return `"${valor.replace(/"/g, '""')}"`
  }
  return valor
}

export function gerarPlanilhaClientesCsv(clientes: ClienteHistorico[]): string {
  const cabecalho = [
    'Nome',
    'Telefone',
    'Total de Agendamentos',
    'Concluídos',
    'Última Data',
    'Último Horário',
    'Último Serviço',
    'Próxima Data Sugerida',
  ]

  const linhas = clientes.map((c) =>
    [
      c.nome,
      formatarTelefone(c.telefone),
      String(c.totalAgendamentos),
      String(c.totalConcluidos),
      formatarDataCurta(c.ultimaData),
      c.ultimoHorario,
      c.ultimoServico,
      formatarDataCurta(c.proximaDataSugerida),
    ]
      .map(escaparCsv)
      .join(';'),
  )

  return `\uFEFF${[cabecalho.map(escaparCsv).join(';'), ...linhas].join('\r\n')}`
}

export function montarListaClientes(
  agenda: AgendamentoDetalhado[],
  manuais: ClienteManual[] = [],
  metadados: Record<string, MetadadosCliente> = {},
  diasRetorno = 7,
): ClienteListagem[] {
  const historico = construirHistoricoClientes(agenda, diasRetorno)
  const porTelefone = new Map<string, ClienteListagem>()

  for (const cliente of historico) {
    const meta = metadados[cliente.telefone] ?? {}
    porTelefone.set(cliente.telefone, {
      ...cliente,
      email: meta.email?.trim() ?? '',
      etiquetas: meta.etiquetas ?? [],
      origem: meta.origem ?? 'Agendamento',
      bloqueado: meta.bloqueado === true,
      ativo: meta.ativo !== false,
      manual: false,
      dataNascimento: normalizarDataNascimento(meta.dataNascimento),
    })
  }

  for (const manual of manuais) {
    const telefone = apenasDigitos(manual.telefone)
    if (!telefone) continue
    const meta = metadados[telefone] ?? {}
    const existente = porTelefone.get(telefone)
    if (existente) {
      porTelefone.set(telefone, {
        ...existente,
        email: meta.email?.trim() || manual.email?.trim() || existente.email,
        etiquetas: meta.etiquetas ?? manual.etiquetas ?? existente.etiquetas,
        origem: meta.origem ?? manual.origem ?? existente.origem,
        bloqueado: meta.bloqueado ?? manual.bloqueado ?? existente.bloqueado,
        ativo: meta.ativo ?? manual.ativo ?? existente.ativo,
        dataNascimento:
          normalizarDataNascimento(meta.dataNascimento) ??
          normalizarDataNascimento(manual.dataNascimento) ??
          existente.dataNascimento,
      })
      continue
    }

    const criado = manual.criadoEm.slice(0, 10)
    porTelefone.set(telefone, {
      telefone,
      nome: manual.nome.trim() || 'Cliente',
      totalAgendamentos: 0,
      totalConcluidos: 0,
      ultimaData: criado,
      ultimoHorario: '00:00',
      ultimoServico: 'Cadastro manual',
      ultimoServicoId: '',
      ultimoProfissionalId: '',
      ultimoProfissionalNome: '',
      proximaDataSugerida: somarDias(criado, diasRetorno),
      historico: [],
      email: meta.email?.trim() || manual.email?.trim() || '',
      etiquetas: meta.etiquetas ?? manual.etiquetas ?? [],
      origem: meta.origem ?? manual.origem ?? 'Cadastro',
      bloqueado: meta.bloqueado ?? manual.bloqueado === true,
      ativo: meta.ativo ?? manual.ativo !== false,
      manual: true,
      dataNascimento:
        normalizarDataNascimento(meta.dataNascimento) ??
        normalizarDataNascimento(manual.dataNascimento),
    })
  }

  return [...porTelefone.values()].sort((a, b) =>
    `${b.ultimaData}T${b.ultimoHorario}`.localeCompare(`${a.ultimaData}T${a.ultimoHorario}`),
  )
}

export function filtrarClientesListagem(
  clientes: ClienteListagem[],
  opcoes: {
    busca?: string
    origem?: string
    etiqueta?: string
    soAtivos?: boolean
    soBloqueados?: boolean
    ordenacao?: OrdenacaoClientes
    agora?: Date
  },
): ClienteListagem[] {
  const termo = (opcoes.busca ?? '').trim().toLowerCase()
  const digitos = termo.replace(/\D/g, '')
  const agora = opcoes.agora ?? new Date()
  const mesAtual = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}`

  let lista = clientes.filter((cliente) => {
    if (opcoes.soAtivos && (!cliente.ativo || cliente.bloqueado)) return false
    if (opcoes.soBloqueados && !cliente.bloqueado) return false
    if (opcoes.origem && opcoes.origem !== 'todas' && cliente.origem !== opcoes.origem) return false
    if (opcoes.etiqueta && opcoes.etiqueta !== 'todas' && !cliente.etiquetas.includes(opcoes.etiqueta)) {
      return false
    }
    if (!termo) return true
    return (
      cliente.nome.toLowerCase().includes(termo) ||
      cliente.email.toLowerCase().includes(termo) ||
      (digitos.length > 0 && cliente.telefone.includes(digitos))
    )
  })

  if (opcoes.ordenacao === 'mes') {
    lista = lista.filter((cliente) => cliente.ultimaData.startsWith(mesAtual))
  }

  if (opcoes.ordenacao === 'az') {
    return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }

  return [...lista].sort((a, b) =>
    `${b.ultimaData}T${b.ultimoHorario}`.localeCompare(`${a.ultimaData}T${a.ultimoHorario}`),
  )
}

export function detectarDuplicadosClientes(clientes: ClienteListagem[]): GrupoDuplicados[] {
  const porNome = new Map<string, ClienteListagem[]>()
  for (const cliente of clientes) {
    const chave = cliente.nome.trim().toLowerCase().replace(/\s+/g, ' ')
    if (!chave) continue
    const lista = porNome.get(chave) ?? []
    lista.push(cliente)
    porNome.set(chave, lista)
  }

  const grupos: GrupoDuplicados[] = []
  for (const [chave, lista] of porNome.entries()) {
    const telefones = new Set(lista.map((item) => item.telefone))
    if (telefones.size > 1) {
      grupos.push({ chave, motivo: 'nome', clientes: lista })
    }
  }

  return grupos.sort((a, b) => b.clientes.length - a.clientes.length)
}

export function gerarPlanilhaClientesListagemCsv(clientes: ClienteListagem[]): string {
  const cabecalho = [
    'Nome',
    'Telefone',
    'E-mail',
    'Origem',
    'Etiquetas',
    'Ativo',
    'Bloqueado',
    'Total de Agendamentos',
    'Concluídos',
    'Última Data',
    'Último Horário',
    'Último Serviço',
    'Próxima Data Sugerida',
  ]

  const linhas = clientes.map((c) =>
    [
      c.nome,
      formatarTelefone(c.telefone),
      c.email,
      c.origem,
      c.etiquetas.join(', '),
      c.ativo ? 'sim' : 'não',
      c.bloqueado ? 'sim' : 'não',
      String(c.totalAgendamentos),
      String(c.totalConcluidos),
      formatarDataCurta(c.ultimaData),
      c.ultimoHorario,
      c.ultimoServico,
      formatarDataCurta(c.proximaDataSugerida),
    ]
      .map(escaparCsv)
      .join(';'),
  )

  return `\uFEFF${[cabecalho.map(escaparCsv).join(';'), ...linhas].join('\r\n')}`
}

export function normalizarDataNascimento(valor?: string | null): string | null {
  if (!valor) return null
  const limpo = valor.trim().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return null
  const [ano, mes, dia] = limpo.split('-').map(Number)
  const data = new Date(ano, mes - 1, dia)
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return null
  return limpo
}

export function mesDiaNascimento(dataNascimento: string): { mes: number; dia: number } | null {
  const normalizada = normalizarDataNascimento(dataNascimento)
  if (!normalizada) return null
  const [, mes, dia] = normalizada.split('-').map(Number)
  return { mes, dia }
}

export function aniversarioNoPeriodo(
  dataNascimento: string,
  periodo: PeriodoAniversario,
  agora = new Date(),
): boolean {
  const partes = mesDiaNascimento(dataNascimento)
  if (!partes) return false

  if (periodo === 'este-mes') {
    return partes.mes === agora.getMonth() + 1
  }

  if (periodo === 'proximo-mes') {
    const proximo = (agora.getMonth() + 1) % 12 + 1
    return partes.mes === proximo
  }

  for (let i = 0; i < 7; i += 1) {
    const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i)
    if (partes.mes === dia.getMonth() + 1 && partes.dia === dia.getDate()) return true
  }
  return false
}

export function filtrarAniversariantes(
  clientes: ClienteListagem[],
  periodo: PeriodoAniversario,
  agora = new Date(),
): ClienteListagem[] {
  return clientes
    .filter(
      (cliente) =>
        cliente.dataNascimento !== null &&
        aniversarioNoPeriodo(cliente.dataNascimento, periodo, agora),
    )
    .sort((a, b) => {
      const da = mesDiaNascimento(a.dataNascimento ?? '')
      const db = mesDiaNascimento(b.dataNascimento ?? '')
      if (!da || !db) return a.nome.localeCompare(b.nome, 'pt-BR')
      if (da.mes !== db.mes) return da.mes - db.mes
      if (da.dia !== db.dia) return da.dia - db.dia
      return a.nome.localeCompare(b.nome, 'pt-BR')
    })
}

export function formatarDataNascimento(dataNascimento: string): string {
  const normalizada = normalizarDataNascimento(dataNascimento)
  if (!normalizada) return dataNascimento
  const [, mes, dia] = normalizada.split('-')
  return `${dia}/${mes}`
}

export function montarMensagemAniversario(
  cliente: Pick<ClienteListagem, 'nome'>,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const primeiroNome = cliente.nome.trim().split(/\s+/)[0] || cliente.nome
  return (
    `Olá, ${primeiroNome}! Aqui é da ${nomeBarbearia}. ` +
    `A equipe deseja um feliz aniversário e muita saúde. ` +
    `Quando quiser agendar seu próximo horário, é só chamar.`
  )
}

export function gerarLinkWhatsappAniversario(
  cliente: Pick<ClienteListagem, 'nome' | 'telefone'>,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const digitos = apenasDigitos(cliente.telefone)
  const numeroComDdi = digitos.startsWith('55') ? digitos : `55${digitos}`
  const texto = encodeURIComponent(montarMensagemAniversario(cliente, nomeBarbearia))
  return `https://wa.me/${numeroComDdi}?text=${texto}`
}

export function diasDesdeData(dataIso: string, agora = new Date()): number {
  const inicio = dataParaDate(dataIso)
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate())
  return Math.floor((hoje.getTime() - inicio.getTime()) / 86_400_000)
}

/** Última visita concluída; se não houver, usa o último atendimento passado que não foi cancelado. */
export function dataUltimaVisita(cliente: ClienteListagem, agora = new Date()): string | null {
  const hoje = dataLocal(agora)
  const concluidos = cliente.historico.filter((item) => item.status === 'Concluído')
  if (concluidos.length > 0) return concluidos[0].data

  const passado = cliente.historico.find(
    (item) => item.status !== 'Cancelado' && `${item.data}T${item.horario}` <= `${hoje}T23:59`,
  )
  return passado?.data ?? null
}

export function clienteTemHorarioFuturo(cliente: ClienteListagem, agora = new Date()): boolean {
  const agoraIso = `${dataLocal(agora)}T${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`
  return cliente.historico.some(
    (item) => item.status === 'Agendado' && `${item.data}T${item.horario}` > agoraIso,
  )
}

export function faixaDaAusencia(dias: number): FaixaSumidos | null {
  if (dias >= 90) return '90+'
  if (dias >= 60) return '60-89'
  if (dias >= 30) return '30-59'
  return null
}

export function filtrarClientesSumidos(
  clientes: ClienteListagem[],
  opcoes: {
    faixa: FaixaSumidos
    minimoVisitas: number
    semHorarioMarcado: boolean
    agora?: Date
  },
): Array<ClienteListagem & { diasSemVir: number; dataUltimaVisita: string }> {
  const agora = opcoes.agora ?? new Date()
  const minimo = Math.max(1, Math.round(opcoes.minimoVisitas))

  return clientes
    .map((cliente) => {
      const ultima = dataUltimaVisita(cliente, agora)
      if (!ultima) return null
      const visitas = cliente.totalConcluidos > 0 ? cliente.totalConcluidos : cliente.historico.filter((item) => item.status !== 'Cancelado').length
      if (visitas < minimo) return null
      const dias = diasDesdeData(ultima, agora)
      if (faixaDaAusencia(dias) !== opcoes.faixa) return null
      if (opcoes.semHorarioMarcado && clienteTemHorarioFuturo(cliente, agora)) return null
      return { ...cliente, diasSemVir: dias, dataUltimaVisita: ultima }
    })
    .filter((item): item is ClienteListagem & { diasSemVir: number; dataUltimaVisita: string } => item !== null)
    .sort((a, b) => b.diasSemVir - a.diasSemVir || a.nome.localeCompare(b.nome, 'pt-BR'))
}

export function montarMensagemSumido(
  cliente: Pick<ClienteListagem, 'nome' | 'ultimoServico'>,
  diasSemVir: number,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const primeiroNome = cliente.nome.trim().split(/\s+/)[0] || cliente.nome
  return (
    `Olá, ${primeiroNome}! Aqui é da ${nomeBarbearia}. ` +
    `Faz ${diasSemVir} dias desde o seu último ${cliente.ultimoServico || 'atendimento'} conosco. ` +
    `Que tal agendarmos seu retorno? É só responder esta mensagem.`
  )
}

export function gerarLinkWhatsappSumido(
  cliente: Pick<ClienteListagem, 'nome' | 'telefone' | 'ultimoServico'>,
  diasSemVir: number,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const digitos = apenasDigitos(cliente.telefone)
  const numeroComDdi = digitos.startsWith('55') ? digitos : `55${digitos}`
  const texto = encodeURIComponent(montarMensagemSumido(cliente, diasSemVir, nomeBarbearia))
  return `https://wa.me/${numeroComDdi}?text=${texto}`
}

/** Último atendimento usado para calcular o retorno ideal do cliente. */
export function ultimoAtendimentoParaRetorno(
  cliente: ClienteListagem,
  agora = new Date(),
): RegistroHistoricoCliente | null {
  const hoje = dataLocal(agora)
  const concluidos = cliente.historico.filter((item) => item.status === 'Concluído')
  if (concluidos.length > 0) return concluidos[0]

  const passado = cliente.historico.find(
    (item) => item.status !== 'Cancelado' && `${item.data}T${item.horario}` <= `${hoje}T23:59`,
  )
  return passado ?? null
}

export function normalizarDiasRetornoIdeal(valor: unknown): number | null {
  const numero = typeof valor === 'number' ? valor : Number(valor)
  if (!Number.isFinite(numero) || numero < 1) return null
  return Math.round(numero)
}

export function lerIntervalosRetornoIdeal(
  bruto: Record<string, unknown> | null | undefined,
): Record<string, number> {
  if (!bruto || typeof bruto !== 'object') return {}
  const mapa: Record<string, number> = {}
  for (const [servicoId, valor] of Object.entries(bruto)) {
    const dias = normalizarDiasRetornoIdeal(valor)
    if (!servicoId || dias === null) continue
    mapa[servicoId] = dias
  }
  return mapa
}

export function filtrarClientesRetorno(
  clientes: ClienteListagem[],
  intervalosPorServico: Record<string, number>,
  periodoDias: PeriodoRetorno,
  agora = new Date(),
): ClienteRetorno[] {
  const hoje = dataLocal(agora)
  const limite = somarDias(hoje, periodoDias)

  return clientes
    .map((cliente) => {
      const atendimento = ultimoAtendimentoParaRetorno(cliente, agora)
      if (!atendimento?.servicoId) return null
      const dias = normalizarDiasRetornoIdeal(intervalosPorServico[atendimento.servicoId])
      if (dias === null) return null
      const dataRetornoIdeal = somarDias(atendimento.data, dias)
      if (dataRetornoIdeal < hoje || dataRetornoIdeal > limite) return null
      return {
        telefone: cliente.telefone,
        nome: cliente.nome,
        email: cliente.email,
        dataUltimaVisita: atendimento.data,
        ultimoHorario: atendimento.horario,
        servicoRetornoId: atendimento.servicoId,
        servicoRetorno: atendimento.servicoNome,
        profissionalNome: atendimento.profissionalNome,
        diasRetornoIdeal: dias,
        dataRetornoIdeal,
      } satisfies ClienteRetorno
    })
    .filter((item): item is ClienteRetorno => item !== null)
    .sort((a, b) =>
      a.dataRetornoIdeal.localeCompare(b.dataRetornoIdeal) || a.nome.localeCompare(b.nome, 'pt-BR'),
    )
}

export function listarServicosSemRetornoIdeal(
  clientes: ClienteListagem[],
  intervalosPorServico: Record<string, number>,
  agora = new Date(),
): ServicoRetornoIdeal[] {
  const mapa = new Map<string, string>()
  for (const cliente of clientes) {
    const atendimento = ultimoAtendimentoParaRetorno(cliente, agora)
    if (!atendimento?.servicoId) continue
    if (normalizarDiasRetornoIdeal(intervalosPorServico[atendimento.servicoId]) !== null) continue
    if (!mapa.has(atendimento.servicoId)) {
      mapa.set(atendimento.servicoId, atendimento.servicoNome || 'Serviço')
    }
  }
  return [...mapa.entries()]
    .map(([id, nome]) => ({ id, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

export function montarMensagemRetornoIdeal(
  cliente: Pick<ClienteRetorno, 'nome' | 'servicoRetorno' | 'dataUltimaVisita' | 'dataRetornoIdeal'>,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const primeiroNome = cliente.nome.trim().split(/\s+/)[0] || cliente.nome
  return (
    `Olá, ${primeiroNome}! Aqui é da ${nomeBarbearia}. ` +
    `Seu último ${cliente.servicoRetorno} foi em ${formatarDataCurta(cliente.dataUltimaVisita)}. ` +
    `Pelo retorno ideal do serviço, a hora de voltar é por volta de ${formatarDataCurta(cliente.dataRetornoIdeal)}. ` +
    `Quer que a gente marque um horário?`
  )
}

export function gerarLinkWhatsappRetornoIdeal(
  cliente: Pick<
    ClienteRetorno,
    'nome' | 'telefone' | 'servicoRetorno' | 'dataUltimaVisita' | 'dataRetornoIdeal'
  >,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const digitos = apenasDigitos(cliente.telefone)
  const numeroComDdi = digitos.startsWith('55') ? digitos : `55${digitos}`
  const texto = encodeURIComponent(montarMensagemRetornoIdeal(cliente, nomeBarbearia))
  return `https://wa.me/${numeroComDdi}?text=${texto}`
}

export function lerClientesDoCsv(conteudo: string): ClienteManual[] {
  const texto = conteudo.replace(/^\uFEFF/, '').trim()
  if (!texto) return []
  const linhas = texto.split(/\r?\n/).filter((linha) => linha.trim().length > 0)
  if (linhas.length === 0) return []

  const separador = linhas[0].includes(';') ? ';' : ','
  const inicio = /nome/i.test(linhas[0]) ? 1 : 0
  const agora = new Date().toISOString()
  const importados: ClienteManual[] = []

  for (let i = inicio; i < linhas.length; i += 1) {
    const partes = linhas[i].split(separador).map((parte) => parte.replace(/^"|"$/g, '').trim())
    const nome = partes[0] ?? ''
    const telefone = apenasDigitos(partes[1] ?? '')
    const email = partes[2] ?? ''
    if (!nome || telefone.length < 10) continue
    importados.push({
      telefone,
      nome,
      email: email || undefined,
      criadoEm: agora,
      origem: 'Importação',
      ativo: true,
      bloqueado: false,
    })
  }

  return importados
}

export function lerMetadadosClientes(barbeariaId: string): Record<string, MetadadosCliente> {
  if (typeof window === 'undefined') return {}
  try {
    const bruto = window.localStorage.getItem(
      chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbeariaId),
    )
    if (!bruto) return {}
    const parsed = JSON.parse(bruto) as Record<string, MetadadosCliente>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function gravarMetadadosCliente(
  barbeariaId: string,
  telefone: string,
  patch: Partial<MetadadosCliente>,
) {
  if (typeof window === 'undefined') return
  const digitos = apenasDigitos(telefone)
  if (!digitos) return
  const chave = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbeariaId)
  const atual = lerMetadadosClientes(barbeariaId)
  atual[digitos] = { ...(atual[digitos] ?? {}), ...patch }
  try {
    window.localStorage.setItem(chave, JSON.stringify(atual))
  } catch {
    // ignora
  }
}

export function listarOptInWhatsappNovidades(
  agenda: AgendamentoDetalhado[],
  barbeariaId: string,
): { telefone: string; nome: string }[] {
  const metadados = lerMetadadosClientes(barbeariaId)
  const porTelefone = new Map<string, string>()
  for (const item of agenda) {
    const tel = apenasDigitos(item.telefone)
    if (!tel) continue
    if (!porTelefone.has(tel)) porTelefone.set(tel, item.clienteNome)
  }
  const lista: { telefone: string; nome: string }[] = []
  for (const [telefone, meta] of Object.entries(metadados)) {
    if (!meta.recebeWhatsappNovidades) continue
    lista.push({
      telefone,
      nome: porTelefone.get(telefone) || 'Cliente',
    })
  }
  return lista
}
