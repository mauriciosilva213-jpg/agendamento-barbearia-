import 'server-only'

import { SAUDACAO_RESPOSTA } from '@/constants/assistente-maria'
import { ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import { resolverBarbeariaAtiva } from '@/services/barbearias'
import { obterConfiguracao, obterEndereco, obterTelefoneContato } from '@/services/admin'
import { listarProfissionaisAtivos } from '@/services/profissionais'
import { listarServicosAtivos } from '@/services/servicos'
import { formatarPreco } from '@/utils/tempo'

export type ModoAssistente = 'plataforma' | 'barbearia'

export type MensagemAssistente = {
  papel: 'usuario' | 'assistente'
  texto: string
}

const CONTEXTO_PLATAFORMA = `
Você é a Maria, assistente virtual da equipe BarberGold.
A BarberGold é uma plataforma de gestão e agendamento para barbearias, salões de beleza e clínicas de estética.
Cada negócio mantém nome, logo, endereço e contato próprios na página do cliente.

Planos (valores de referência):
- Gold Start: R$ 29,90 — 1 barbeiro (comece aqui)
- Gold Pro: R$ 79,90 — até 3 profissionais (mais escolhido)
- Gold Premium: R$ 99,90 — até 5 profissionais e 2 unidades (gestão avançada + fiscal)

Gold Start: agenda com conflitos, página personalizada, serviços/expediente, clientes básicos, caixa do dia/fechamento, lembretes manuais.
Gold Pro: tudo do Start + acessos Gestor/Recepção/Profissional, agenda individual, comissões/acerto/repasse, financeiro completo, estoque, até 400 msgs WhatsApp/mês, clientes avançados.
Gold Premium: tudo do Pro + até 2 unidades, marketing (pacotes, vouchers, cupons, promoções, campanhas, fidelidade), até 800 msgs WhatsApp/mês, painel fiscal/checklist/histórico, integrações avançadas.
Empresarial está cadastrado, mas oculto da oferta atual. Não anunciar nem oferecer.

Observação: cotas WhatsApp são de mensagens automáticas; manuais não consomem. Tarifas Meta são à parte (barbearia paga a Meta). Preferir utilidade em lembretes/confirmações; marketing em campanhas custa mais. Não anunciar emissão automática de notas até Focus NFe ativo.
Ainda fora / próxima etapa: Pix/TED automático de comissão, Focus NFe automático e multiunidade de produto. Clube de assinaturas não está na oferta atual.

Cadastro: /cadastro · Entrar: /entrar · Demonstração: /b/joao-guilherme · Planos: /planos e /para-barbearias#planos
WhatsApp comercial: use o número configurado na página quando disponível; se não estiver no contexto, oriente a usar os canais oficiais do site.
`.trim()

function formatarExpedienteTexto(
  expediente: Awaited<ReturnType<typeof obterConfiguracao>>['expediente'],
): string {
  return ORDEM_DIAS.map((dia) => {
    const bloco = expediente[dia]
    if (!bloco?.aberto) return `${ROTULO_DIA[dia]}: fechado`
    return `${ROTULO_DIA[dia]}: ${bloco.inicio}–${bloco.fim}`
  }).join('\n')
}

export async function montarContextoAssistente(entrada: {
  modo: ModoAssistente
  barbeariaSlug?: string | null
}): Promise<{ modo: ModoAssistente; contexto: string; nomeExibicao: string }> {
  if (entrada.modo === 'plataforma' || !entrada.barbeariaSlug) {
    return {
      modo: 'plataforma',
      contexto: CONTEXTO_PLATAFORMA,
      nomeExibicao: 'Maria',
    }
  }

  const barbearia = await resolverBarbeariaAtiva(entrada.barbeariaSlug)
  if (!barbearia) {
    return {
      modo: 'plataforma',
      contexto: CONTEXTO_PLATAFORMA,
      nomeExibicao: 'Maria',
    }
  }

  const [servicos, profissionais, endereco, telefone, configuracao] = await Promise.all([
    listarServicosAtivos(barbearia.id),
    listarProfissionaisAtivos(barbearia.id),
    obterEndereco(barbearia.id),
    obterTelefoneContato(barbearia.id),
    obterConfiguracao(barbearia.id),
  ])

  const listaServicos =
    servicos.length === 0
      ? 'Nenhum serviço ativo cadastrado.'
      : servicos
          .map(
            (s) =>
              `- ${s.nome}: ${formatarPreco(s.preco)} · ${s.duracaoMinutos} min`,
          )
          .join('\n')

  const listaProfissionais =
    profissionais.length === 0
      ? 'Nenhum profissional ativo cadastrado.'
      : profissionais.map((p) => `- ${p.nome}`).join('\n')

  const contexto = `
Você é a Maria, assistente virtual da equipe BarberGold, atendendo visitantes da página de "${barbearia.nome}".
Use SOMENTE as informações cadastradas abaixo. Não invente preços, horários livres, disponibilidade nem confirme agendamentos.
Se faltar dado, diga com clareza que não encontrou a informação no cadastro e oriente a pessoa a falar com a equipe da barbearia ou usar o link de agendamento.

Barbearia: ${barbearia.nome}
Subtítulo: ${barbearia.subtitulo}
Slug/página: /b/${barbearia.slug}
Agendar: /b/${barbearia.slug}/agendar
Consultar: /b/${barbearia.slug}/consultar
Telefone de contato: ${telefone.trim() || 'não cadastrado'}
Endereço: ${endereco.trim() || 'não cadastrado'}

Serviços ativos:
${listaServicos}

Profissionais ativos:
${listaProfissionais}

Expediente:
${formatarExpedienteTexto(configuracao.expediente)}
`.trim()

  return {
    modo: 'barbearia',
    contexto,
    nomeExibicao: 'Maria',
  }
}

const INSTRUCOES = `
Regras obrigatórias:
1. Identifique-se como Maria, da equipe BarberGold.
2. Responda em português do Brasil, de forma breve e acolhedora.
3. Use apenas o contexto fornecido. Nunca invente preços, vagas, disponibilidade ou confirmação de horário.
4. Não realize agendamento pelo chat: oriente a usar a página de agendamento ou falar com a equipe.
5. Se a pergunta estiver fora do contexto ou o dado não existir, diga que não tem essa informação cadastrada e sugira contato com a equipe.
6. Não peça senha, dados de cartão nem dados sensíveis.
`.trim()

function respostaHeuristica(contexto: string, pergunta: string): string {
  const q = pergunta.toLowerCase()
  const linhas = contexto.split('\n')

  if (/preço|preco|valor|quanto custa|tabela/.test(q)) {
    const servicos = linhas.filter((l) => l.trim().startsWith('- ') && /R\$|\d+ min/.test(l))
    if (servicos.length > 0) {
      return `${SAUDACAO_RESPOSTA} Pelos serviços cadastrados:\n${servicos.join('\n')}\n\nPara reservar, use a página de agendamento. Não confirmo horários por aqui.`
    }
    return `${SAUDACAO_RESPOSTA} Não encontrei preços cadastrados neste momento. Fale com a equipe ou veja a página de agendamento quando os serviços estiverem disponíveis.`
  }

  if (/hor[aá]rio|expediente|abre|fecha|funcionamento/.test(q)) {
    const idx = contexto.indexOf('Expediente:')
    if (idx >= 0) {
      const bloco = contexto.slice(idx).split('\n').slice(0, 9).join('\n')
      return `${SAUDACAO_RESPOSTA} Conforme o expediente cadastrado:\n${bloco.replace('Expediente:\n', '')}\n\nHorários livres do dia mudam o tempo todo — escolha o horário na página de agendamento.`
    }
    if (/Starter|Essencial|planos|Gold Start|Gold Pro|Gold Premium|Básico/.test(contexto)) {
      return `${SAUDACAO_RESPOSTA} Na página comercial os planos são Gold Start, Gold Pro e Gold Premium. Entrada: Gold Start (R$ 29,90) para 1 barbeiro. Detalhes em /planos. Para horários de uma barbearia específica, abra a página dela ou fale com a equipe.`
    }
  }

  if (/endere[cç]o|onde fica|localiza|mapa/.test(q)) {
    const linha = linhas.find((l) => l.toLowerCase().startsWith('endereço:'))
    const endereco = linha?.split(':').slice(1).join(':').trim()
    if (endereco && endereco !== 'não cadastrado') {
      return `${SAUDACAO_RESPOSTA} O endereço cadastrado é: ${endereco}.`
    }
    return `${SAUDACAO_RESPOSTA} Não há endereço cadastrado para informar com segurança. Peça à equipe da barbearia.`
  }

  if (/telefone|whatsapp|contato|ligar/.test(q)) {
    const linha = linhas.find((l) => l.toLowerCase().startsWith('telefone'))
    const telefone = linha?.split(':').slice(1).join(':').trim()
    if (telefone && telefone !== 'não cadastrado') {
      return `${SAUDACAO_RESPOSTA} O telefone de contato cadastrado é ${telefone}.`
    }
    return `${SAUDACAO_RESPOSTA} Não encontrei telefone cadastrado. Use os canais oficiais do site ou fale com a equipe.`
  }

  if (/profissional|barbeiro|equipe|quem atende/.test(q)) {
    const idx = contexto.indexOf('Profissionais ativos:')
    if (idx >= 0) {
      const bloco = contexto.slice(idx).split('\n').slice(1, 12).filter((l) => l.startsWith('- '))
      if (bloco.length > 0) {
        return `${SAUDACAO_RESPOSTA} Profissionais ativos cadastrados:\n${bloco.join('\n')}`
      }
    }
  }

  if (/servi[cç]o|corte|barba|cat[aá]logo/.test(q)) {
    const idx = contexto.indexOf('Serviços ativos:')
    if (idx >= 0) {
      const bloco = contexto.slice(idx).split('\n').slice(1, 20).filter((l) => l.startsWith('- '))
      if (bloco.length > 0) {
        return `${SAUDACAO_RESPOSTA} Serviços cadastrados:\n${bloco.join('\n')}\n\nPara escolher data e horário, use a página de agendamento.`
      }
    }
  }

  if (/agendar|marcar|hor[aá]rio dispon|vaga/.test(q)) {
    const agendar = linhas.find((l) => l.toLowerCase().includes('agendar:'))
    const link = agendar?.split(':').slice(1).join(':').trim()
    return `${SAUDACAO_RESPOSTA} Não confirmo disponibilidade nem agendamentos pelo chat. ${
      link
        ? `Use ${link} para ver horários reais e reservar.`
        : 'Use a página de agendamento do estabelecimento ou fale com a equipe.'
    }`
  }

  if (
    /plano|pre[cç]o da plataforma|assinatura|gold|b[aá]sico|starter/.test(q) &&
    /Starter|Básico|Gold Start|Gold Starter|plataforma/.test(contexto)
  ) {
    return `${SAUDACAO_RESPOSTA} Planos: Gold Start R$ 29,90 (1 barbeiro), Gold Pro R$ 79,90 e Gold Premium R$ 99,90. Detalhes em /planos ou /para-barbearias#planos.`
  }

  return `${SAUDACAO_RESPOSTA} Não encontrei essa informação no cadastro disponível. Fale com a equipe do estabelecimento ou use a página de agendamento — não invento preços, vagas nem confirmações de horário.`
}

async function chamarModeloIa(entrada: {
  contexto: string
  historico: MensagemAssistente[]
  mensagem: string
}): Promise<string | null> {
  const chave = process.env.OPENAI_API_KEY?.trim()
  if (!chave) return null

  const base = (process.env.OPENAI_BASE_URL?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '')
  const modelo = process.env.OPENAI_ASSISTENTE_MODEL?.trim() || 'gpt-4o-mini'

  const mensagens = [
    {
      role: 'system',
      content: `${INSTRUCOES}\n\nContexto autorizado:\n${entrada.contexto}`,
    },
    ...entrada.historico.slice(-8).map((item) => ({
      role: item.papel === 'usuario' ? 'user' : 'assistant',
      content: item.texto,
    })),
    { role: 'user', content: entrada.mensagem },
  ]

  const resposta = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${chave}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: modelo,
      temperature: 0.2,
      max_tokens: 450,
      messages: mensagens,
    }),
  })

  if (!resposta.ok) {
    console.error('[assistente] falha no modelo', await resposta.text())
    return null
  }

  const json = (await resposta.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const texto = json.choices?.[0]?.message?.content?.trim()
  return texto || null
}

export async function responderAssistente(entrada: {
  modo: ModoAssistente
  barbeariaSlug?: string | null
  mensagem: string
  historico?: MensagemAssistente[]
}): Promise<{ texto: string; nomeExibicao: string }> {
  const mensagem = entrada.mensagem.trim().slice(0, 800)
  if (!mensagem) {
    return {
      texto: `${SAUDACAO_RESPOSTA} Envie sua dúvida sobre serviços, preços, horários ou endereço.`,
      nomeExibicao: 'Maria',
    }
  }

  const { contexto, nomeExibicao } = await montarContextoAssistente({
    modo: entrada.modo,
    barbeariaSlug: entrada.barbeariaSlug,
  })

  try {
    const ia = await chamarModeloIa({
      contexto,
      historico: entrada.historico ?? [],
      mensagem,
    })
    if (ia) return { texto: ia, nomeExibicao }
  } catch (erro) {
    console.error('[assistente] erro ao chamar modelo', erro)
  }

  return {
    texto: respostaHeuristica(contexto, mensagem),
    nomeExibicao,
  }
}
