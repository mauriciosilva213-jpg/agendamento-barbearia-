import { BARBEARIA_PADRAO } from '@/constants/barbearia'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'
import { formatarDataCurta } from '@/utils/tempo'

export interface RegistroHistoricoCliente {
  id: string
  data: string
  horario: string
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

export function montarMensagemWhatsappRetorno(
  cliente: ClienteHistorico,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const primeiroNome = cliente.nome.trim().split(/\s+/)[0] || cliente.nome
  const ultimaDataBr = formatarDataCurta(cliente.ultimaData)
  const proximaDataBr = formatarDataCurta(cliente.proximaDataSugerida)

  return (
    `Olá, ${primeiroNome}! Aqui é da ${nomeBarbearia}. ` +
    `Seu último atendimento (${cliente.ultimoServico}) foi em ${ultimaDataBr} às ${cliente.ultimoHorario}. ` +
    `Que tal já garantirmos o próximo para o dia ${proximaDataBr} às ${cliente.ultimoHorario}?\n\n` +
    `Digite *1* para reagendar ou digite *2* para desconsiderar a mensagem.`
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
): string {
  const dataBr = formatarDataCurta(item.data)
  return (
    `Olá, ${item.clienteNome}! Lembrete do seu agendamento na ${nomeBarbearia}:\n\n` +
    `Serviço: ${item.servicoNome}\n` +
    `Profissional: ${item.profissionalNome}\n` +
    `Data: ${dataBr} às ${item.horario}\n\n` +
    `Te esperamos! Caso precise cancelar ou remarcar, avise com antecedência.`
  )
}

export function gerarLinkWhatsappLembrete(
  item: AgendamentoDetalhado,
  nomeBarbearia = BARBEARIA_PADRAO.nome,
): string {
  const digitos = apenasDigitos(item.telefone)
  const numeroComDdi = digitos.startsWith('55') ? digitos : `55${digitos}`
  const texto = encodeURIComponent(montarMensagemLembreteAgendamento(item, nomeBarbearia))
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
