import 'server-only'

import { ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import {
  OBJETIVOS_INICIAIS,
  TAMANHOS_EQUIPE,
  TIPOS_NEGOCIO,
  type ConfiguracaoInicial,
  type DadosEtapaLocalEquipe,
  type DadosEtapaNegocio,
  type DadosEtapaServicosHorarios,
  type ObjetivoInicial,
  type ProfissionalInicial,
  type ServicoInicial,
  type TamanhoEquipe,
  type TipoNegocio,
} from '@/models/configuracao-inicial'
import type { Profissional, Resultado, Servico } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'
import { minutosDoHorario } from '@/utils/tempo'

function normalizarPausa(
  inicio: string | null | undefined,
  fim: string | null | undefined,
): Resultado<{ inicio: string | null; fim: string | null }> {
  const pausaInicio = inicio?.trim() || null
  const pausaFim = fim?.trim() || null
  if (!pausaInicio && !pausaFim) return { ok: true, valor: { inicio: null, fim: null } }
  if (!pausaInicio || !pausaFim) {
    return { ok: false, mensagem: 'Informe o início e o fim da pausa para almoço.' }
  }
  if (minutosDoHorario(pausaInicio) >= minutosDoHorario(pausaFim)) {
    return { ok: false, mensagem: 'O fim da pausa para almoço precisa ser depois do início.' }
  }
  return { ok: true, valor: { inicio: pausaInicio.slice(0, 5), fim: pausaFim.slice(0, 5) } }
}

function ehTipoNegocio(valor: string): valor is TipoNegocio {
  return (TIPOS_NEGOCIO as readonly string[]).includes(valor)
}

function ehTamanhoEquipe(valor: string): valor is TamanhoEquipe {
  return (TAMANHOS_EQUIPE as readonly string[]).includes(valor)
}

function normalizarObjetivos(valores: string[]): ObjetivoInicial[] {
  const validos = new Set<string>(OBJETIVOS_INICIAIS)
  const unicos: ObjetivoInicial[] = []
  for (const item of valores) {
    const limpo = item.trim()
    if (!validos.has(limpo)) continue
    if (unicos.includes(limpo as ObjetivoInicial)) continue
    unicos.push(limpo as ObjetivoInicial)
  }
  return unicos
}

function normalizarProfissionais(lista: ProfissionalInicial[]): Resultado<ProfissionalInicial[]> {
  const limpos: ProfissionalInicial[] = []
  for (const item of lista ?? []) {
    const nome = item.nome?.trim() ?? ''
    const whatsapp = apenasDigitos(item.whatsapp ?? '')
    const id = item.id?.trim() || `pro-${Date.now()}-${limpos.length + 1}`
    if (!nome && !whatsapp) continue
    if (nome.length < 2 || nome.length > 80) {
      return { ok: false, mensagem: 'Informe o nome de cada pessoa (entre 2 e 80 caracteres).' }
    }
    if (whatsapp && !telefoneValido(whatsapp)) {
      return {
        ok: false,
        mensagem: 'Informe um WhatsApp válido com DDD para cada pessoa, ou deixe em branco.',
      }
    }
    limpos.push({ id, nome, whatsapp })
  }
  return { ok: true, valor: limpos }
}

export async function obterConfiguracaoInicialServico(
  barbeariaId: string,
): Promise<ConfiguracaoInicial | null> {
  return obterRepositorio().obterConfiguracaoInicial(barbeariaId)
}

export async function salvarEtapaNegocioConfiguracaoInicialServico(
  barbeariaId: string,
  entrada: DadosEtapaNegocio,
): Promise<Resultado<ConfiguracaoInicial>> {
  const tipoNegocio = entrada.tipoNegocio?.trim() ?? ''
  if (!ehTipoNegocio(tipoNegocio)) {
    return { ok: false, mensagem: 'Selecione um tipo de negócio válido.' }
  }

  const nomeNegocio = entrada.nomeNegocio?.trim() ?? ''
  if (nomeNegocio.length < 3 || nomeNegocio.length > 120) {
    return {
      ok: false,
      mensagem: 'Informe o nome do negócio (entre 3 e 120 caracteres).',
    }
  }

  const tamanhoEquipe = entrada.tamanhoEquipe?.trim() ?? ''
  if (!ehTamanhoEquipe(tamanhoEquipe)) {
    return { ok: false, mensagem: 'Selecione quantas pessoas atendem clientes.' }
  }

  const objetivos = normalizarObjetivos(entrada.objetivos ?? [])

  const repositorio = obterRepositorio()
  const barbearia = await repositorio.obterBarbeariaPorId(barbeariaId)
  if (!barbearia) {
    return { ok: false, mensagem: 'Barbearia não encontrada.' }
  }

  const salva = await repositorio.salvarEtapaNegocioConfiguracaoInicial(barbeariaId, {
    tipoNegocio,
    nomeNegocio,
    tamanhoEquipe,
    objetivos,
  })

  await repositorio.atualizarBarbearia(barbeariaId, {
    nome: nomeNegocio,
    subtitulo: barbearia.subtitulo || 'Agenda BarberGold',
    logoUrl: barbearia.logoUrl,
    ativa: barbearia.ativa,
  })

  return { ok: true, valor: salva }
}

export async function salvarEtapaLocalEquipeConfiguracaoInicialServico(
  barbeariaId: string,
  entrada: DadosEtapaLocalEquipe,
): Promise<Resultado<ConfiguracaoInicial>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterConfiguracaoInicial(barbeariaId)
  if (!atual || !atual.nomeNegocio) {
    return { ok: false, mensagem: 'Conclua a etapa Negócio antes de continuar.' }
  }

  const whatsappClientes = apenasDigitos(entrada.whatsappClientes ?? '')
  if (whatsappClientes && !telefoneValido(whatsappClientes)) {
    return { ok: false, mensagem: 'Informe um WhatsApp válido com DDD (10 ou 11 dígitos).' }
  }

  const endereco = entrada.endereco?.trim() ?? ''
  if (endereco.length > 240) {
    return { ok: false, mensagem: 'O endereço deve ter no máximo 240 caracteres.' }
  }

  const profissionais = normalizarProfissionais(entrada.profissionais ?? [])
  if (!profissionais.ok) return profissionais

  const salva = await repositorio.salvarEtapaLocalEquipeConfiguracaoInicial(barbeariaId, {
    whatsappClientes,
    endereco,
    donoAtende: Boolean(entrada.donoAtende),
    profissionais: profissionais.valor,
  })

  if (whatsappClientes) {
    await repositorio.salvarTelefoneContato(barbeariaId, whatsappClientes)
  }
  if (endereco) {
    await repositorio.salvarEndereco(barbeariaId, endereco)
  }

  // Sincroniza o catálogo de profissionais com a equipe informada nesta etapa.
  const existentes = await repositorio.listarProfissionais(barbeariaId)
  const idsUsados = new Set<string>()
  const montados: Profissional[] = []

  const admins = await repositorio.listarUsuariosAdmin(barbeariaId)
  const donoAdmin = admins.find((item) => item.papel === 'dono') ?? admins[0]

  if (entrada.donoAtende) {
    const donoExistente = existentes.find((item) => item.id === 'pro-dono') ?? existentes[0]
    const idDono = donoExistente?.id || 'pro-dono'
    idsUsados.add(idDono)
    montados.push({
      id: idDono,
      nome: donoAdmin?.nome?.trim() || donoExistente?.nome || 'Responsável',
      ativo: true,
    })
  }

  for (const pessoa of profissionais.valor) {
    const id = pessoa.id.startsWith('pro-') ? pessoa.id : `pro-${pessoa.id}`
    if (idsUsados.has(id)) continue
    idsUsados.add(id)
    montados.push({
      id,
      nome: pessoa.nome,
      ativo: true,
    })
  }

  // Se ninguém atende ainda, mantém ao menos um profissional inativo placeholder? Melhor garantir um ativo.
  if (montados.length === 0) {
    const base = existentes[0]
    montados.push({
      id: base?.id || 'pro-dono',
      nome: base?.nome || 'Profissional',
      ativo: true,
    })
  }

  for (const profissional of montados) {
    await repositorio.salvarProfissional(barbeariaId, profissional)
  }

  // Desativa profissionais antigos que saíram da lista do wizard (sem excluir vínculos históricos).
  for (const antigo of existentes) {
    if (idsUsados.has(antigo.id)) continue
    await repositorio.salvarProfissional(barbeariaId, { ...antigo, ativo: false })
  }

  return { ok: true, valor: salva }
}

function normalizarServicosEntrada(lista: ServicoInicial[]): Resultado<ServicoInicial[]> {
  if (!Array.isArray(lista) || lista.length === 0) {
    return { ok: false, mensagem: 'Adicione pelo menos um serviço para continuar.' }
  }
  const limpos: ServicoInicial[] = []
  for (const item of lista) {
    const nome = item.nome?.trim() ?? ''
    const id = item.id?.trim() || `svc-${Date.now()}-${limpos.length + 1}`
    if (nome.length < 2 || nome.length > 80) {
      return { ok: false, mensagem: 'Informe o nome de cada serviço (entre 2 e 80 caracteres).' }
    }
    if (
      item.duracaoMinutos == null ||
      !Number.isInteger(item.duracaoMinutos) ||
      item.duracaoMinutos < 15 ||
      item.duracaoMinutos > 240
    ) {
      return { ok: false, mensagem: `Informe a duração de "${nome}" em minutos (entre 15 e 240).` }
    }
    if (item.preco == null || !Number.isFinite(item.preco) || item.preco <= 0) {
      return { ok: false, mensagem: `Informe um preço válido para "${nome}".` }
    }
    limpos.push({
      id,
      nome,
      duracaoMinutos: item.duracaoMinutos,
      preco: Number(item.preco),
    })
  }
  return { ok: true, valor: limpos }
}

export async function salvarEtapaServicosHorariosConfiguracaoInicialServico(
  barbeariaId: string,
  entrada: DadosEtapaServicosHorarios,
): Promise<Resultado<ConfiguracaoInicial>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterConfiguracaoInicial(barbeariaId)
  if (!atual || !atual.nomeNegocio) {
    return { ok: false, mensagem: 'Conclua as etapas anteriores antes de continuar.' }
  }

  const servicos = normalizarServicosEntrada(entrada.servicos ?? [])
  if (!servicos.ok) return servicos

  const expediente = entrada.expediente
  if (!expediente) {
    return { ok: false, mensagem: 'Informe os horários de atendimento.' }
  }

  let algumDiaAberto = false
  for (const dia of ORDEM_DIAS) {
    const bloco = expediente[dia]
    if (!bloco?.aberto) {
      expediente[dia] = {
        aberto: false,
        inicio: null,
        fim: null,
        pausaInicio: null,
        pausaFim: null,
        pausaAtiva: bloco.pausaAtiva === true,
      }
      continue
    }
    if (!bloco.inicio || !bloco.fim) {
      return { ok: false, mensagem: `Informe início e fim de ${ROTULO_DIA[dia]}.` }
    }
    if (minutosDoHorario(bloco.inicio) >= minutosDoHorario(bloco.fim)) {
      return { ok: false, mensagem: `O fim de ${ROTULO_DIA[dia]} precisa ser depois do início.` }
    }
    const pausa = normalizarPausa(bloco.pausaInicio, bloco.pausaFim)
    if (!pausa.ok) return pausa
    algumDiaAberto = true
    expediente[dia] = {
      aberto: true,
      inicio: bloco.inicio,
      fim: bloco.fim,
      pausaInicio: pausa.valor.inicio,
      pausaFim: pausa.valor.fim,
      pausaAtiva: Boolean(pausa.valor.inicio),
    }
  }
  if (!algumDiaAberto) {
    return { ok: false, mensagem: 'Mantenha pelo menos um dia de atendimento.' }
  }

  const salva = await repositorio.salvarEtapaServicosHorariosConfiguracaoInicial(barbeariaId, {
    servicos: servicos.valor,
    expediente,
  })

  await repositorio.salvarExpediente(barbeariaId, expediente)

  const existentes = await repositorio.listarServicos(barbeariaId)
  const idsUsados = new Set<string>()
  for (const item of servicos.valor) {
    idsUsados.add(item.id)
    const servico: Servico = {
      id: item.id,
      nome: item.nome,
      duracaoMinutos: item.duracaoMinutos!,
      preco: item.preco!,
      ativo: true,
    }
    await repositorio.salvarServico(barbeariaId, servico)
  }
  for (const antigo of existentes) {
    if (idsUsados.has(antigo.id)) continue
    await repositorio.salvarServico(barbeariaId, { ...antigo, ativo: false })
  }

  return { ok: true, valor: salva }
}

export async function concluirConfiguracaoInicialServico(
  barbeariaId: string,
): Promise<Resultado<ConfiguracaoInicial>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterConfiguracaoInicial(barbeariaId)
  if (!atual) {
    return { ok: false, mensagem: 'Conclua as etapas anteriores antes de criar o painel.' }
  }

  if (!atual.tipoNegocio || !ehTipoNegocio(atual.tipoNegocio)) {
    return { ok: false, mensagem: 'Revise a categoria do negócio antes de criar o painel.' }
  }
  const nomeNegocio = atual.nomeNegocio?.trim() ?? ''
  if (nomeNegocio.length < 3 || nomeNegocio.length > 120) {
    return { ok: false, mensagem: 'Revise o nome do negócio antes de criar o painel.' }
  }
  if (!atual.tamanhoEquipe || !ehTamanhoEquipe(atual.tamanhoEquipe)) {
    return { ok: false, mensagem: 'Revise o tamanho da equipe antes de criar o painel.' }
  }

  const whatsapp = apenasDigitos(atual.whatsappClientes ?? '')
  if (whatsapp && !telefoneValido(whatsapp)) {
    return { ok: false, mensagem: 'Revise o WhatsApp antes de criar o painel.' }
  }
  if ((atual.endereco?.trim().length ?? 0) > 240) {
    return { ok: false, mensagem: 'Revise o endereço antes de criar o painel.' }
  }

  if (!atual.donoAtende && atual.profissionais.length === 0) {
    return { ok: false, mensagem: 'Cadastre quem atende os clientes antes de criar o painel.' }
  }

  const servicos = normalizarServicosEntrada(atual.servicos)
  if (!servicos.ok) return servicos

  const expediente = atual.expediente
  if (!expediente) {
    return { ok: false, mensagem: 'Informe os horários de atendimento antes de criar o painel.' }
  }
  let algumDiaAberto = false
  for (const dia of ORDEM_DIAS) {
    const bloco = expediente[dia]
    if (!bloco?.aberto) continue
    if (!bloco.inicio || !bloco.fim) {
      return { ok: false, mensagem: `Informe início e fim de ${ROTULO_DIA[dia]}.` }
    }
    if (minutosDoHorario(bloco.inicio) >= minutosDoHorario(bloco.fim)) {
      return {
        ok: false,
        mensagem: `O fim de ${ROTULO_DIA[dia]} precisa ser depois do início.`,
      }
    }
    algumDiaAberto = true
  }
  if (!algumDiaAberto) {
    return {
      ok: false,
      mensagem: 'Mantenha pelo menos um dia de atendimento antes de criar o painel.',
    }
  }

  const salva = await repositorio.concluirConfiguracaoInicial(barbeariaId)
  return { ok: true, valor: salva }
}
