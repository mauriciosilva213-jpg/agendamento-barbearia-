import type { Agendamento, ConviteRetornoCliente, StatusAutomacaoWhatsapp } from '@/models/tipos'
import { enviarMensagemWhatsapp, whatsappConfigurado } from '@/services/whatsapp'
import { obterRepositorio } from '@/storage'
import { montarMensagemConviteProximoCorte, somarDias } from '@/utils/clientes'
import { apenasDigitos } from '@/utils/telefone'
import { dataLocal } from '@/utils/tempo'

export interface ResumoConvitesRetorno {
  configurado: boolean
  intervaloDias: number
  dataAlvo: string
  barbeariasProcessadas: number
  totalElegiveis: number
  enviados: number
  falhas: number
  detalhes: Array<{
    barbeariaId: string
    telefone: string
    clienteNome: string
    status: 'enviado' | 'falha' | 'ignorado'
    erro?: string
  }>
}

function obterIntervaloDias(): number {
  const bruto = Number(process.env.CONVITE_RETORNO_DIAS)
  if (Number.isFinite(bruto) && bruto >= 1 && bruto <= 90) {
    return Math.round(bruto)
  }
  return 15
}

function escolherUltimaVisita(agendamentos: Agendamento[]): Agendamento | null {
  const concluidos = agendamentos.filter((item) => item.status === 'Concluído')
  if (concluidos.length === 0) return null
  return concluidos.reduce((melhor, item) => {
    const chave = `${item.data}T${item.horario}`
    const chaveMelhor = `${melhor.data}T${melhor.horario}`
    return chave > chaveMelhor ? item : melhor
  })
}

function temAgendamentoFuturo(agendamentos: Agendamento[], hojeIso: string): boolean {
  return agendamentos.some(
    (item) => item.status === 'Agendado' && item.data >= hojeIso,
  )
}

export async function processarConvitesRetornoAutomaticos(
  agora = new Date(),
): Promise<ResumoConvitesRetorno> {
  const intervaloDias = obterIntervaloDias()
  const configurado = whatsappConfigurado()
  const repositorio = obterRepositorio()
  const hojeIso = dataLocal(agora)
  const dataAlvo = somarDias(hojeIso, -intervaloDias)

  const barbearias = (await repositorio.listarBarbeariasElegiveisLembrete()).filter(
    (b) => b.ativa && !b.ficticia && b.notificacoesAtivas,
  )

  const resumo: ResumoConvitesRetorno = {
    configurado,
    intervaloDias,
    dataAlvo,
    barbeariasProcessadas: barbearias.length,
    totalElegiveis: 0,
    enviados: 0,
    falhas: 0,
    detalhes: [],
  }

  if (!configurado) {
    await repositorio.registrarExecucaoAutomacaoWhatsapp('convites-retorno', {
      ...resumo,
      origem: 'cron',
    })
    return resumo
  }

  for (const barbearia of barbearias) {
    const janelaInicio = somarDias(dataAlvo, -2)
    const janelaFim = somarDias(hojeIso, 60)
    const agendamentos = (await repositorio.listarAgendamentos(barbearia.id)).filter(
      (item) => item.data >= janelaInicio && item.data <= janelaFim,
    )

    const porTelefone = new Map<string, Agendamento[]>()
    for (const item of agendamentos) {
      const telefone = apenasDigitos(item.telefone)
      if (!telefone) continue
      const lista = porTelefone.get(telefone) ?? []
      lista.push(item)
      porTelefone.set(telefone, lista)
    }

    for (const [telefone, lista] of porTelefone) {
      const ultima = escolherUltimaVisita(lista)
      if (!ultima || ultima.data !== dataAlvo) continue
      if (temAgendamentoFuturo(lista, hojeIso)) continue

      const estado = await repositorio.obterConviteRetorno(barbearia.id, telefone)
      // Opt-out vale só para o ciclo desta visita; nova visita libera novo convite
      if (estado?.optOut && estado.ultimaVisitaData === ultima.data) continue
      // Já enviou convite para esta mesma visita
      if (estado?.ultimoEnvioEm && estado.ultimaVisitaData === ultima.data) continue

      resumo.totalElegiveis += 1
      const clienteNome = ultima.clienteNome.trim() || 'Cliente'
      const mensagemConvite = montarMensagemConviteProximoCorte(
        {
          nome: clienteNome,
          ultimoServico: 'corte de cabelo',
          ultimaData: ultima.data,
        },
        barbearia.nome,
      )

      try {
        const retorno = await enviarMensagemWhatsapp({
          telefone,
          mensagem: mensagemConvite,
        })
        if (!retorno.ok) {
          resumo.falhas += 1
          resumo.detalhes.push({
            barbeariaId: barbearia.id,
            telefone,
            clienteNome,
            status: 'falha',
            erro: retorno.erro || retorno.motivo,
          })
          continue
        }

        await repositorio.registrarConviteRetornoEnviado({
          barbeariaId: barbearia.id,
          telefone,
          clienteNome,
          ultimoServico: 'corte de cabelo',
          ultimaVisitaData: ultima.data,
        })
        resumo.enviados += 1
        resumo.detalhes.push({
          barbeariaId: barbearia.id,
          telefone,
          clienteNome,
          status: 'enviado',
        })
      } catch (erro) {
        resumo.falhas += 1
        resumo.detalhes.push({
          barbeariaId: barbearia.id,
          telefone,
          clienteNome,
          status: 'falha',
          erro: erro instanceof Error ? erro.message : 'Falha ao enviar convite.',
        })
      }
    }
  }

  await repositorio.registrarExecucaoAutomacaoWhatsapp('convites-retorno', {
    configurado: resumo.configurado,
    intervaloDias: resumo.intervaloDias,
    dataAlvo: resumo.dataAlvo,
    barbeariasProcessadas: resumo.barbeariasProcessadas,
    totalElegiveis: resumo.totalElegiveis,
    enviados: resumo.enviados,
    falhas: resumo.falhas,
    origem: 'cron',
  })

  return resumo
}

export async function obterStatusAutomacaoWhatsapp(
  barbeariaId: string,
): Promise<StatusAutomacaoWhatsapp> {
  const repositorio = obterRepositorio()
  const [ultimoLembreteCron, ultimoConviteCron, convites] = await Promise.all([
    repositorio.obterExecucaoAutomacaoWhatsapp('lembretes'),
    repositorio.obterExecucaoAutomacaoWhatsapp('convites-retorno'),
    repositorio.listarConvitesRetornoBarbearia(barbeariaId),
  ])

  const brutoLembrete = Number(process.env.LEMBRETE_ANTECEDENCIA_HORAS)
  const antecedenciaLembreteHoras =
    Number.isFinite(brutoLembrete) && brutoLembrete > 0 && brutoLembrete <= 168
      ? brutoLembrete
      : 24

  const barbearia = await repositorio.obterBarbeariaPorId(barbeariaId)

  return {
    whatsappConfigurado: whatsappConfigurado(),
    cronSecretConfigurado: Boolean(process.env.CRON_SECRET?.trim()),
    notificacoesBarbeariaAtivas: Boolean(barbearia?.notificacoesAtivas),
    intervaloConviteDias: obterIntervaloDias(),
    antecedenciaLembreteHoras,
    ultimoLembreteCron,
    ultimoConviteCron,
    ultimoConviteBarbeariaEm: convites[0]?.ultimoEnvioEm ?? null,
    totalConvitesBarbearia: convites.length,
    respostasConfirmar: convites.filter((item) => item.resposta === '1').length,
    respostasNaoConfirmar: convites.filter((item) => item.resposta === '2').length,
    aguardandoResposta: convites.filter((item) => !item.resposta).length,
    convites,
  }
}

export async function processarRespostaConviteRetorno(entrada: {
  telefone: string
  texto: string
}): Promise<{
  ok: boolean
  resposta?: '1' | '2'
  convite?: ConviteRetornoCliente
  mensagem?: string
}> {
  const texto = entrada.texto.trim()
  const match = /(?:^|\D)([12])(?:\D|$)/.exec(texto)
  if (!match) {
    return { ok: false, mensagem: 'Resposta não reconhecida. Envie 1 ou 2.' }
  }
  const resposta = match[1] as '1' | '2'
  const repositorio = obterRepositorio()
  const convite = await repositorio.registrarRespostaConviteRetorno({
    telefone: apenasDigitos(entrada.telefone),
    resposta,
  })
  if (!convite) {
    return { ok: false, resposta, mensagem: 'Nenhum convite pendente para este telefone.' }
  }
  return { ok: true, resposta, convite }
}
