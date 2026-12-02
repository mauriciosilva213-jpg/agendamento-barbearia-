import { createClient } from '@supabase/supabase-js'

import { listarAgenda } from '@/services/agenda'
import { enviarMensagemWhatsapp, whatsappConfigurado } from '@/services/whatsapp'
import { montarMensagemLembreteAgendamento } from '@/utils/clientes'
import { dataParaDate } from '@/utils/tempo'

export interface ResumoLembretes {
  configurado: boolean
  antecedenciaHoras: number
  totalElegiveis: number
  enviados: number
  falhas: number
  detalhes: Array<{
    agendamentoId: string
    clienteNome: string
    data: string
    horario: string
    status: 'enviado' | 'falha'
    erro?: string
  }>
}

function obterAntecedenciaHoras(): number {
  const bruto = Number(process.env.LEMBRETE_ANTECEDENCIA_HORAS)
  if (Number.isFinite(bruto) && bruto > 0 && bruto <= 168) {
    return bruto
  }
  return 24
}

function criarClienteSupabaseServidor() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) return null
  return createClient(url, chave, { auth: { persistSession: false } })
}

async function obterIdsJaEnviados(ids: string[]): Promise<Set<string>> {
  const resultado = new Set<string>()
  if (ids.length === 0) return resultado

  const supabase = criarClienteSupabaseServidor()
  if (!supabase) return resultado

  const { data, error } = await supabase
    .from('agendamentos')
    .select('id, lembrete_enviado_em')
    .in('id', ids)
    .not('lembrete_enviado_em', 'is', null)

  if (error || !data) return resultado
  for (const linha of data) {
    if (linha.id) resultado.add(String(linha.id))
  }
  return resultado
}

async function marcarLembreteEnviado(id: string): Promise<void> {
  const supabase = criarClienteSupabaseServidor()
  if (!supabase) return

  await supabase
    .from('agendamentos')
    .update({ lembrete_enviado_em: new Date().toISOString() })
    .eq('id', id)
}

export async function processarLembretesAutomaticos(agora = new Date()): Promise<ResumoLembretes> {
  const antecedenciaHoras = obterAntecedenciaHoras()
  const configurado = whatsappConfigurado()
  const agenda = await listarAgenda()

  const limiteMs = antecedenciaHoras * 60 * 60 * 1000
  const agoraMs = agora.getTime()

  const candidatos = agenda.filter((item) => {
    if (item.status !== 'Agendado') return false
    const inicioMs = dataParaDate(item.data, item.horario).getTime()
    const diferenca = inicioMs - agoraMs
    return diferenca > 0 && diferenca <= limiteMs
  })

  const jaEnviados = await obterIdsJaEnviados(candidatos.map((item) => item.id))
  const elegiveis = candidatos.filter((item) => !jaEnviados.has(item.id))

  if (!configurado) {
    return {
      configurado: false,
      antecedenciaHoras,
      totalElegiveis: elegiveis.length,
      enviados: 0,
      falhas: 0,
      detalhes: [],
    }
  }

  let enviados = 0
  let falhas = 0
  const detalhes: ResumoLembretes['detalhes'] = []

  for (const item of elegiveis) {
    const mensagem = montarMensagemLembreteAgendamento(item)
    const retorno = await enviarMensagemWhatsapp({
      telefone: item.telefone,
      mensagem,
    })

    if (retorno.ok) {
      enviados += 1
      await marcarLembreteEnviado(item.id)
      detalhes.push({
        agendamentoId: item.id,
        clienteNome: item.clienteNome,
        data: item.data,
        horario: item.horario,
        status: 'enviado',
      })
    } else {
      falhas += 1
      detalhes.push({
        agendamentoId: item.id,
        clienteNome: item.clienteNome,
        data: item.data,
        horario: item.horario,
        status: 'falha',
        erro: retorno.erro,
      })
    }
  }

  return {
    configurado: true,
    antecedenciaHoras,
    totalElegiveis: elegiveis.length,
    enviados,
    falhas,
    detalhes,
  }
}
