import type { Agendamento, AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import { enviarMensagemWhatsapp, whatsappConfigurado } from '@/services/whatsapp'
import { obterRepositorio } from '@/storage'
import { montarMensagemLembreteAgendamento } from '@/utils/clientes'

export interface ResumoLembretes {
  configurado: boolean
  antecedenciaHoras: number
  barbeariasProcessadas: number
  totalElegiveis: number
  enviados: number
  falhas: number
  detalhes: Array<{
    barbeariaId: string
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

/** Formata Date como timestamp local ISO `YYYY-MM-DDTHH:mm:ss` compatível com `agendamentos.inicio_em`. */
function formatarTimestampLocal(data: Date): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  const hora = String(data.getHours()).padStart(2, '0')
  const min = String(data.getMinutes()).padStart(2, '0')
  const seg = String(data.getSeconds()).padStart(2, '0')
  return `${ano}-${mes}-${dia}T${hora}:${min}:${seg}`
}

function detalharParaMensagem(
  agendamento: Agendamento,
  servicos: Servico[],
  profissionais: Profissional[],
): AgendamentoDetalhado {
  const servico = servicos.find((item) => item.id === agendamento.servicoId)
  const profissional = profissionais.find((item) => item.id === agendamento.profissionalId)

  return {
    ...agendamento,
    servicoNome: servico?.nome ?? 'Serviço',
    profissionalNome: profissional?.nome ?? 'Profissional',
    duracaoMinutos:
      agendamento.duracaoMinutos > 0
        ? agendamento.duracaoMinutos
        : (servico?.duracaoMinutos ?? 0),
    preco: servico?.preco ?? 0,
  }
}

export async function processarLembretesAutomaticos(agora = new Date()): Promise<ResumoLembretes> {
  const antecedenciaHoras = obterAntecedenciaHoras()
  const configurado = whatsappConfigurado()
  const repositorio = obterRepositorio()

  const barbearias = (await repositorio.listarBarbeariasElegiveisLembrete()).filter(
    (b) => b.ativa && !b.ficticia && b.notificacoesAtivas,
  )

  if (!configurado) {
    const vazio = {
      configurado: false,
      antecedenciaHoras,
      barbeariasProcessadas: barbearias.length,
      totalElegiveis: 0,
      enviados: 0,
      falhas: 0,
      detalhes: [] as ResumoLembretes['detalhes'],
    }
    await repositorio.registrarExecucaoAutomacaoWhatsapp('lembretes', {
      ...vazio,
      origem: 'cron',
    })
    return vazio
  }

  const limite = new Date(agora.getTime() + antecedenciaHoras * 60 * 60 * 1000)
  const inicioMinIso = formatarTimestampLocal(agora)
  const inicioMaxIso = formatarTimestampLocal(limite)

  let totalElegiveis = 0
  let enviados = 0
  let falhas = 0
  const detalhes: ResumoLembretes['detalhes'] = []

  for (const barbearia of barbearias) {
    // Trava dupla no código do servidor antes de reivindicar qualquer agendamento
    if (!barbearia.ativa || barbearia.ficticia || !barbearia.notificacoesAtivas) {
      continue
    }

    const reivindicados = await repositorio.reivindicarLembretesPendentes(
      barbearia.id,
      inicioMinIso,
      inicioMaxIso,
    )
    if (reivindicados.length === 0) continue

    const [servicos, profissionais] = await Promise.all([
      repositorio.listarServicos(barbearia.id),
      repositorio.listarProfissionais(barbearia.id),
    ])

    totalElegiveis += reivindicados.length

    for (const item of reivindicados) {
      const detalhado = detalharParaMensagem(item, servicos, profissionais)
      const mensagem = montarMensagemLembreteAgendamento(detalhado, barbearia.nome)

      try {
        const retorno = await enviarMensagemWhatsapp({
          telefone: detalhado.telefone,
          mensagem,
        })

        if (retorno.ok) {
          enviados += 1
          await repositorio.confirmarLembreteEnviado(barbearia.id, detalhado.id)
          detalhes.push({
            barbeariaId: barbearia.id,
            agendamentoId: detalhado.id,
            clienteNome: detalhado.clienteNome,
            data: detalhado.data,
            horario: detalhado.horario,
            status: 'enviado',
          })
        } else {
          falhas += 1
          await repositorio.liberarLockLembrete(barbearia.id, detalhado.id)
          detalhes.push({
            barbeariaId: barbearia.id,
            agendamentoId: detalhado.id,
            clienteNome: detalhado.clienteNome,
            data: detalhado.data,
            horario: detalhado.horario,
            status: 'falha',
            erro: retorno.erro,
          })
        }
      } catch (erro) {
        falhas += 1
        await repositorio.liberarLockLembrete(barbearia.id, detalhado.id)
        detalhes.push({
          barbeariaId: barbearia.id,
          agendamentoId: detalhado.id,
          clienteNome: detalhado.clienteNome,
          data: detalhado.data,
          horario: detalhado.horario,
          status: 'falha',
          erro: erro instanceof Error ? erro.message : 'Erro inesperado ao enviar lembrete.',
        })
      }
    }
  }

  const resumo = {
    configurado: true,
    antecedenciaHoras,
    barbeariasProcessadas: barbearias.length,
    totalElegiveis,
    enviados,
    falhas,
    detalhes,
  }
  await repositorio.registrarExecucaoAutomacaoWhatsapp('lembretes', {
    configurado: resumo.configurado,
    antecedenciaHoras: resumo.antecedenciaHoras,
    barbeariasProcessadas: resumo.barbeariasProcessadas,
    totalElegiveis: resumo.totalElegiveis,
    enviados: resumo.enviados,
    falhas: resumo.falhas,
    origem: 'cron',
  })
  return resumo
}
