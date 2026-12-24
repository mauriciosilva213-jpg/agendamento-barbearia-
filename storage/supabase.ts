import type { SupabaseClient } from '@supabase/supabase-js'

import { ENDERECO_INICIAL, TELEFONE_CONTATO_INICIAL } from '@/constants/barbearia'
import type {
  Agendamento,
  Barbearia,
  ConviteRetornoCliente,
  DiaSemana,
  ExecucaoAutomacaoWhatsapp,
  TipoAutomacaoWhatsapp,
  PapelAdmin,
  Profissional,
  RegistroOnboardingBarbearia,
  Servico,
  SolicitacaoCadastro,
  StatusAgendamento,
  StatusSolicitacaoCadastro,
  UsuarioAdmin,
} from '@/models/tipos'
import type {
  ConfiguracaoInicial,
  DadosEtapaLocalEquipe,
  DadosEtapaNegocio,
  DadosEtapaServicosHorarios,
  EtapaConfiguracaoInicial,
  ExpedienteInicial,
  ObjetivoInicial,
  ProfissionalInicial,
  ServicoInicial,
  TamanhoEquipe,
  TipoNegocio,
} from '@/models/configuracao-inicial'
import { DIAS_SEMANA } from '@/models/tipos'
import {
  type CampoDuplicidadeCadastro,
  ErroAvaliacaoDuplicada,
  ErroConflitoHorario,
  ErroIntegridadeTenant,
  ErroSlugDuplicado,
  ErroSolicitacaoDuplicada,
  type Expediente,
  type FiltroAgendamentosPeriodo,
  type Repositorio,
} from '@/storage/repositorio'
import type { AvaliacaoCliente } from '@/utils/avaliacoes'
import { apenasDigitos } from '@/utils/telefone'

interface LinhaBarbearia {
  id: string
  slug: string
  nome: string
  subtitulo: string
  logo_url: string | null
  ficticia: boolean
  notificacoes_ativas: boolean
  ativa: boolean
}

interface LinhaServico {
  id: string
  nome: string
  duracao_minutos: number
  preco: number | string
  ativo: boolean
}

interface LinhaProfissional {
  id: string
  nome: string
  ativo: boolean
}

interface LinhaExpediente {
  dia: DiaSemana
  aberto: boolean
  inicio: string | null
  fim: string | null
  pausa_inicio: string | null
  pausa_fim: string | null
}

interface LinhaAgendamento {
  id: string
  barbearia_id: string
  cliente_nome: string
  telefone: string
  servico_id: string
  profissional_id: string
  data: string
  horario: string
  duracao_minutos: number
  observacoes: string | null
  status: StatusAgendamento
  criado_em: string
}

interface LinhaUsuarioAdmin {
  id: string
  barbearia_id: string
  email: string
  nome: string
  senha_hash: string
  papel: PapelAdmin
  ativo: boolean
  profissional_id?: string | null
}

const COLUNAS_USUARIO_ADMIN =
  'id, barbearia_id, email, nome, senha_hash, papel, ativo, profissional_id'
const COLUNAS_USUARIO_ADMIN_BASE =
  'id, barbearia_id, email, nome, senha_hash, papel, ativo'

const COLUNAS_BARBEARIA =
  'id, slug, nome, subtitulo, logo_url, ficticia, notificacoes_ativas, ativa'

const COLUNAS_AGENDAMENTO =
  'id, barbearia_id, cliente_nome, telefone, servico_id, profissional_id, data, horario, duracao_minutos, observacoes, status, criado_em'

/** O Postgres devolve time como "09:00:00". A aplicação trabalha com "09:00". */
function hora(valor: string | null): string | null {
  return valor ? valor.slice(0, 5) : null
}

function lancar(erro: { message: string } | null): void {
  if (erro) throw new Error(erro.message)
}

function paraBarbearia(linha: LinhaBarbearia): Barbearia {
  return {
    id: linha.id,
    slug: linha.slug,
    nome: linha.nome,
    subtitulo: linha.subtitulo,
    logoUrl: linha.logo_url,
    ficticia: linha.ficticia,
    notificacoesAtivas: linha.notificacoes_ativas,
    ativa: linha.ativa,
  }
}

function paraServico(linha: LinhaServico): Servico {
  return {
    id: linha.id,
    nome: linha.nome,
    duracaoMinutos: Number(linha.duracao_minutos),
    preco: Number(linha.preco),
    ativo: linha.ativo,
  }
}

function paraProfissional(linha: LinhaProfissional): Profissional {
  return {
    id: linha.id,
    nome: linha.nome,
    ativo: linha.ativo,
  }
}

function paraAgendamento(linha: LinhaAgendamento): Agendamento {
  return {
    id: linha.id,
    barbeariaId: linha.barbearia_id,
    clienteNome: linha.cliente_nome,
    telefone: linha.telefone,
    servicoId: linha.servico_id,
    profissionalId: linha.profissional_id,
    data: linha.data,
    horario: linha.horario.slice(0, 5),
    duracaoMinutos: Number(linha.duracao_minutos),
    observacoes: linha.observacoes ?? '',
    status: linha.status,
    criadoEm: linha.criado_em,
  }
}

function paraUsuarioAdmin(linha: LinhaUsuarioAdmin): UsuarioAdmin {
  return {
    id: linha.id,
    barbeariaId: linha.barbearia_id,
    email: linha.email,
    nome: linha.nome,
    senhaHash: linha.senha_hash,
    papel: linha.papel,
    ativo: linha.ativo,
    profissionalId: linha.profissional_id ?? null,
  }
}

/**
 * Implementação Supabase multiempresa. Usa a chave secret no servidor (que ignora RLS),
 * por isso TODA operação aplica filtro explícito por `barbearia_id`.
 * Só deve ser importada por código de servidor.
 */

function normalizarServicosJson(valor: unknown): ServicoInicial[] {
  if (!Array.isArray(valor)) return []
  const lista: ServicoInicial[] = []
  for (const item of valor) {
    if (!item || typeof item !== 'object') continue
    const bruto = item as Record<string, unknown>
    const id = typeof bruto.id === 'string' ? bruto.id.trim() : ''
    const nome = typeof bruto.nome === 'string' ? bruto.nome.trim() : ''
    if (!id || !nome) continue
    const duracaoRaw = bruto.duracaoMinutos
    const precoRaw = bruto.preco
    lista.push({
      id,
      nome,
      duracaoMinutos:
        typeof duracaoRaw === 'number' && Number.isFinite(duracaoRaw) ? duracaoRaw : null,
      preco: typeof precoRaw === 'number' && Number.isFinite(precoRaw) ? precoRaw : null,
    })
  }
  return lista
}

function normalizarExpedienteJson(valor: unknown): ExpedienteInicial | null {
  if (!valor || typeof valor !== 'object') return null
  return valor as ExpedienteInicial
}

function normalizarEquipeJson(valor: unknown): ProfissionalInicial[] {
  if (!Array.isArray(valor)) return []
  const lista: ProfissionalInicial[] = []
  for (const item of valor) {
    if (!item || typeof item !== 'object') continue
    const bruto = item as Record<string, unknown>
    const id = typeof bruto.id === 'string' ? bruto.id.trim() : ''
    const nome = typeof bruto.nome === 'string' ? bruto.nome.trim() : ''
    const whatsapp = typeof bruto.whatsapp === 'string' ? bruto.whatsapp.trim() : ''
    if (!id || !nome) continue
    lista.push({ id, nome, whatsapp })
  }
  return lista
}

function mapearConfiguracaoInicial(linha: {
  barbearia_id: string
  etapa_atual: number
  concluida: boolean
  tipo_negocio: string | null
  nome_negocio: string | null
  tamanho_equipe: string | null
  objetivos: string[] | null
  whatsapp_clientes?: string | null
  endereco?: string | null
  dono_atende?: boolean | null
  equipe?: unknown
  servicos?: unknown
  expediente?: unknown
  atualizado_em: string
  criado_em: string
}): ConfiguracaoInicial {
  return {
    barbeariaId: linha.barbearia_id,
    etapaAtual: Math.min(4, Math.max(1, Number(linha.etapa_atual) || 1)) as EtapaConfiguracaoInicial,
    concluida: Boolean(linha.concluida),
    tipoNegocio: (linha.tipo_negocio as TipoNegocio | null) ?? null,
    nomeNegocio: linha.nome_negocio,
    tamanhoEquipe: (linha.tamanho_equipe as TamanhoEquipe | null) ?? null,
    objetivos: (linha.objetivos ?? []) as ObjetivoInicial[],
    whatsappClientes: linha.whatsapp_clientes ?? null,
    endereco: linha.endereco ?? null,
    donoAtende: linha.dono_atende ?? true,
    profissionais: normalizarEquipeJson(linha.equipe),
    servicos: normalizarServicosJson(linha.servicos),
    expediente: normalizarExpedienteJson(linha.expediente),
    atualizadoEm: linha.atualizado_em,
    criadoEm: linha.criado_em,
  }
}

function paraConviteRetorno(linha: {
  barbearia_id: string
  telefone: string
  cliente_nome: string
  ultimo_servico: string | null
  ultima_visita_data: string | null
  ultimo_envio_em: string | null
  resposta: string | null
  respondido_em: string | null
  opt_out: boolean
}): ConviteRetornoCliente {
  const resposta =
    linha.resposta === '1' || linha.resposta === '2' ? linha.resposta : null
  return {
    barbeariaId: linha.barbearia_id,
    telefone: linha.telefone,
    clienteNome: linha.cliente_nome,
    ultimoServico: linha.ultimo_servico,
    ultimaVisitaData: linha.ultima_visita_data,
    ultimoEnvioEm: linha.ultimo_envio_em,
    resposta,
    respondidoEm: linha.respondido_em,
    optOut: Boolean(linha.opt_out),
  }
}

function paraExecucaoAutomacao(linha: {
  tipo: string
  executado_em: string
  resumo: unknown
}): ExecucaoAutomacaoWhatsapp {
  const tipo: TipoAutomacaoWhatsapp =
    linha.tipo === 'lembretes' ? 'lembretes' : 'convites-retorno'
  const resumo =
    linha.resumo && typeof linha.resumo === 'object' && !Array.isArray(linha.resumo)
      ? (linha.resumo as Record<string, unknown>)
      : {}
  return {
    tipo,
    executadoEm: linha.executado_em,
    resumo,
  }
}

function paraAvaliacao(linha: {
  id: string
  agendamento_id: string | null
  cliente_nome: string
  telefone: string | null
  profissional_id: string
  profissional_nome: string
  nota: number
  comentario: string | null
  data_atendimento: string
  criado_em: string
}): AvaliacaoCliente {
  return {
    id: linha.id,
    agendamentoId: linha.agendamento_id ?? undefined,
    clienteNome: linha.cliente_nome,
    telefone: linha.telefone ?? undefined,
    profissionalId: linha.profissional_id,
    profissionalNome: linha.profissional_nome,
    nota: Number(linha.nota),
    comentario: linha.comentario ?? '',
    dataAtendimento: linha.data_atendimento.slice(0, 10),
    criadoEm: linha.criado_em,
  }
}

const CAMPOS_AVALIACAO =
  'id, agendamento_id, cliente_nome, telefone, profissional_id, profissional_nome, nota, comentario, data_atendimento, criado_em'

function linhasUsuarioAdmin(data: unknown): UsuarioAdmin[] {
  const linhas = Array.isArray(data) ? data : data ? [data] : []
  return (linhas as LinhaUsuarioAdmin[]).map(paraUsuarioAdmin)
}

async function consultarUsuariosAdmin(
  cliente: SupabaseClient,
  filtrar: (
    consulta: ReturnType<ReturnType<SupabaseClient['from']>['select']>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<UsuarioAdmin[]> {
  const tentar = (colunas: string) => filtrar(cliente.from('usuarios_admin').select(colunas))
  const primeira = await tentar(COLUNAS_USUARIO_ADMIN)
  if (!primeira.error) return linhasUsuarioAdmin(primeira.data)
  if (!primeira.error.message.includes('profissional_id')) lancar(primeira.error)
  const segunda = await tentar(COLUNAS_USUARIO_ADMIN_BASE)
  lancar(segunda.error)
  return linhasUsuarioAdmin(segunda.data)
}

export function criarRepositorioSupabase(cliente: SupabaseClient): Repositorio {
  return {
    async obterBarbeariaPorId(barbeariaId: string) {
      const { data, error } = await cliente
        .from('barbearias')
        .select(COLUNAS_BARBEARIA)
        .eq('id', barbeariaId)
        .maybeSingle()
      lancar(error)
      return data ? paraBarbearia(data as LinhaBarbearia) : null
    },

    async obterBarbeariaPorSlug(slug: string) {
      const { data, error } = await cliente
        .from('barbearias')
        .select(COLUNAS_BARBEARIA)
        .eq('slug', slug)
        .maybeSingle()
      lancar(error)
      return data ? paraBarbearia(data as LinhaBarbearia) : null
    },

    async listarBarbearias() {
      const { data, error } = await cliente
        .from('barbearias')
        .select(COLUNAS_BARBEARIA)
        .order('id')
      lancar(error)
      return ((data ?? []) as LinhaBarbearia[]).map(paraBarbearia)
    },

    async listarBarbeariasElegiveisLembrete() {
      const { data, error } = await cliente
        .from('barbearias')
        .select(COLUNAS_BARBEARIA)
        .eq('ativa', true)
        .eq('ficticia', false)
        .eq('notificacoes_ativas', true)
      lancar(error)
      return ((data ?? []) as LinhaBarbearia[]).map(paraBarbearia)
    },

    async criarBarbeariaOnboarding(registro: RegistroOnboardingBarbearia) {
      const expedienteLista = DIAS_SEMANA.map((dia) => ({
        dia,
        aberto: registro.expediente[dia].aberto,
        inicio: registro.expediente[dia].aberto ? registro.expediente[dia].inicio : null,
        fim: registro.expediente[dia].aberto ? registro.expediente[dia].fim : null,
      }))

      const { data, error } = await cliente.rpc('criar_barbearia_onboarding', {
        p_slug: registro.barbearia.slug,
        p_nome: registro.barbearia.nome,
        p_subtitulo: registro.barbearia.subtitulo,
        p_logo_url: registro.barbearia.logoUrl,
        p_telefone_contato: registro.telefoneContato,
        p_endereco: registro.endereco,
        p_intervalo_minutos: registro.intervaloMinutos,
        p_expediente: expedienteLista,
        p_servicos: registro.servicos,
        p_profissionais: registro.profissionais,
        p_admin_email: registro.admin.email,
        p_admin_nome: registro.admin.nome,
        p_admin_senha_hash: registro.admin.senhaHash,
      })

      if (error?.code === '23505') {
        throw new ErroSlugDuplicado()
      }
      lancar(error)

      const linha = Array.isArray(data) ? (data[0] as LinhaBarbearia | undefined) : (data as LinhaBarbearia | null)
      if (!linha) {
        throw new Error('Não foi possível confirmar o cadastro da nova barbearia.')
      }
      return paraBarbearia(linha)
    },

    async listarServicos(barbeariaId: string) {
      const { data, error } = await cliente
        .from('servicos')
        .select('id, nome, duracao_minutos, preco, ativo')
        .eq('barbearia_id', barbeariaId)
        .order('ordem')
        .order('nome')
      lancar(error)
      return ((data ?? []) as LinhaServico[]).map(paraServico)
    },

    async obterServico(barbeariaId: string, id: string) {
      const { data, error } = await cliente
        .from('servicos')
        .select('id, nome, duracao_minutos, preco, ativo')
        .eq('barbearia_id', barbeariaId)
        .eq('id', id)
        .maybeSingle()
      lancar(error)
      return data ? paraServico(data as LinhaServico) : null
    },

    async salvarServico(barbeariaId: string, servico: Servico) {
      const { error } = await cliente.from('servicos').upsert(
        {
          barbearia_id: barbeariaId,
          id: servico.id,
          nome: servico.nome,
          duracao_minutos: servico.duracaoMinutos,
          preco: servico.preco,
          ativo: servico.ativo,
        },
        { onConflict: 'barbearia_id,id' },
      )
      lancar(error)
    },

    async listarProfissionais(barbeariaId: string) {
      const { data, error } = await cliente
        .from('profissionais')
        .select('id, nome, ativo')
        .eq('barbearia_id', barbeariaId)
        .order('ordem')
        .order('nome')
      lancar(error)
      return ((data ?? []) as LinhaProfissional[]).map(paraProfissional)
    },

    async obterProfissional(barbeariaId: string, id: string) {
      const { data, error } = await cliente
        .from('profissionais')
        .select('id, nome, ativo')
        .eq('barbearia_id', barbeariaId)
        .eq('id', id)
        .maybeSingle()
      lancar(error)
      return data ? paraProfissional(data as LinhaProfissional) : null
    },

    async salvarProfissional(barbeariaId: string, profissional: Profissional) {
      const { error } = await cliente.from('profissionais').upsert(
        {
          barbearia_id: barbeariaId,
          id: profissional.id,
          nome: profissional.nome,
          ativo: profissional.ativo,
        },
        { onConflict: 'barbearia_id,id' },
      )
      lancar(error)
    },

    async excluirProfissional(barbeariaId: string, id: string) {
      const { error } = await cliente
        .from('profissionais')
        .delete()
        .eq('barbearia_id', barbeariaId)
        .eq('id', id)
      lancar(error)
    },

    async obterConfiguracao(barbeariaId: string) {
      const { data, error } = await cliente
        .from('configuracao')
        .select('intervalo_minutos, telefone_contato, endereco')
        .eq('barbearia_id', barbeariaId)
        .maybeSingle()
      // PGRST116: 0 linhas — barbearia sem config ainda; usa defaults em vez de quebrar a vitrine.
      if (error && error.code !== 'PGRST116') lancar(error)
      return {
        intervaloMinutos: Number(data?.intervalo_minutos) || 30,
        telefoneContato:
          typeof data?.telefone_contato === 'string' && data.telefone_contato.trim()
            ? data.telefone_contato.trim()
            : TELEFONE_CONTATO_INICIAL,
        endereco:
          typeof data?.endereco === 'string' && data.endereco.trim()
            ? data.endereco.trim()
            : ENDERECO_INICIAL,
      }
    },

    async salvarTelefoneContato(barbeariaId: string, telefone: string) {
      const { error } = await cliente
        .from('configuracao')
        .update({ telefone_contato: telefone })
        .eq('barbearia_id', barbeariaId)
      lancar(error)
    },

    async salvarEndereco(barbeariaId: string, endereco: string) {
      const { error } = await cliente
        .from('configuracao')
        .update({ endereco })
        .eq('barbearia_id', barbeariaId)
      lancar(error)
    },

    async listarExpediente(barbeariaId: string) {
      const { data, error } = await cliente
        .from('expediente')
        .select('dia, aberto, inicio, fim, pausa_inicio, pausa_fim')
        .eq('barbearia_id', barbeariaId)
      lancar(error)
      const expediente = {} as Expediente
      for (const linha of (data ?? []) as LinhaExpediente[]) {
        expediente[linha.dia] = {
          aberto: linha.aberto,
          inicio: hora(linha.inicio),
          fim: hora(linha.fim),
          pausaInicio: hora(linha.pausa_inicio),
          pausaFim: hora(linha.pausa_fim),
        }
      }
      for (const dia of DIAS_SEMANA) {
        if (!expediente[dia]) expediente[dia] = { aberto: false, inicio: null, fim: null }
      }
      return expediente
    },

    async salvarExpediente(barbeariaId: string, expediente: Expediente) {
      const linhas = DIAS_SEMANA.map((dia) => {
        const bloco = expediente[dia]
        return {
          barbearia_id: barbeariaId,
          dia,
          aberto: bloco.aberto,
          inicio: bloco.aberto ? bloco.inicio : null,
          fim: bloco.aberto ? bloco.fim : null,
          pausa_inicio: bloco.aberto ? (bloco.pausaInicio ?? null) : null,
          pausa_fim: bloco.aberto ? (bloco.pausaFim ?? null) : null,
        }
      })
      const { error } = await cliente
        .from('expediente')
        .upsert(linhas, { onConflict: 'barbearia_id,dia' })
      lancar(error)
    },

    async listarAgendamentos(barbeariaId: string) {
      const { data, error } = await cliente
        .from('agendamentos')
        .select(COLUNAS_AGENDAMENTO)
        .eq('barbearia_id', barbeariaId)
      lancar(error)
      return ((data ?? []) as LinhaAgendamento[]).map(paraAgendamento)
    },

    async listarAgendamentosPorPeriodo(
      barbeariaId: string,
      filtro: FiltroAgendamentosPeriodo,
    ) {
      let consulta = cliente
        .from('agendamentos')
        .select(COLUNAS_AGENDAMENTO)
        .eq('barbearia_id', barbeariaId)
        .eq('profissional_id', filtro.profissionalId)
        .gte('data', filtro.dataInicio)
        .lte('data', filtro.dataFim)

      if (filtro.apenasAgendados) {
        consulta = consulta.eq('status', 'Agendado')
      }

      const { data, error } = await consulta
      lancar(error)
      return ((data ?? []) as LinhaAgendamento[]).map(paraAgendamento)
    },

    async listarAgendamentosPorTelefone(barbeariaId: string, telefone: string) {
      const { data, error } = await cliente
        .from('agendamentos')
        .select(COLUNAS_AGENDAMENTO)
        .eq('barbearia_id', barbeariaId)
        .eq('telefone', telefone)
      lancar(error)
      return ((data ?? []) as LinhaAgendamento[]).map(paraAgendamento)
    },

    async obterAgendamentoPorId(barbeariaId: string, id: string) {
      const { data, error } = await cliente
        .from('agendamentos')
        .select(COLUNAS_AGENDAMENTO)
        .eq('barbearia_id', barbeariaId)
        .eq('id', id)
        .maybeSingle()
      lancar(error)
      return data ? paraAgendamento(data as LinhaAgendamento) : null
    },

    async profissionalPossuiAgendamentos(barbeariaId: string, profissionalId: string) {
      const { count, error } = await cliente
        .from('agendamentos')
        .select('id', { count: 'exact', head: true })
        .eq('barbearia_id', barbeariaId)
        .eq('profissional_id', profissionalId)
      lancar(error)
      return (count ?? 0) > 0
    },

    async inserirAgendamento(barbeariaId: string, agendamento: Agendamento) {
      const { error } = await cliente.from('agendamentos').insert({
        id: agendamento.id,
        barbearia_id: barbeariaId,
        cliente_nome: agendamento.clienteNome,
        telefone: agendamento.telefone,
        servico_id: agendamento.servicoId,
        profissional_id: agendamento.profissionalId,
        data: agendamento.data,
        horario: agendamento.horario,
        duracao_minutos: agendamento.duracaoMinutos,
        observacoes: agendamento.observacoes || null,
        status: agendamento.status,
      })
      if (error) {
        if (error.code === '23P01') throw new ErroConflitoHorario()
        if (error.code === '23503') throw new ErroIntegridadeTenant()
        throw new Error(error.message)
      }
    },

    async atualizarStatus(barbeariaId: string, id: string, status: StatusAgendamento) {
      const { error } = await cliente
        .from('agendamentos')
        .update({ status })
        .eq('barbearia_id', barbeariaId)
        .eq('id', id)
      lancar(error)
    },

    async atualizarContatoCliente(
      barbeariaId: string,
      entrada: {
        telefoneAtual: string
        telefoneNovo: string
        clienteNome: string
      },
    ) {
      const telefoneAtual = apenasDigitos(entrada.telefoneAtual)
      const telefoneNovo = apenasDigitos(entrada.telefoneNovo)
      const clienteNome = entrada.clienteNome.trim() || 'Cliente'

      const { data, error } = await cliente
        .from('agendamentos')
        .update({
          telefone: telefoneNovo,
          cliente_nome: clienteNome,
        })
        .eq('barbearia_id', barbeariaId)
        .eq('telefone', telefoneAtual)
        .select('id')
      lancar(error)
      const agendamentosAtualizados = data?.length ?? 0

      if (telefoneAtual === telefoneNovo) {
        const { error: erroConvite } = await cliente
          .from('convites_retorno_cliente')
          .update({
            cliente_nome: clienteNome,
            atualizado_em: new Date().toISOString(),
          })
          .eq('barbearia_id', barbeariaId)
          .eq('telefone', telefoneAtual)
        lancar(erroConvite)
        return { agendamentosAtualizados }
      }

      const { data: conviteAntigo, error: erroBusca } = await cliente
        .from('convites_retorno_cliente')
        .select(
          'barbearia_id, telefone, cliente_nome, ultimo_servico, ultima_visita_data, ultimo_envio_em, resposta, respondido_em, opt_out',
        )
        .eq('barbearia_id', barbeariaId)
        .eq('telefone', telefoneAtual)
        .maybeSingle()
      lancar(erroBusca)

      if (conviteAntigo) {
        const agora = new Date().toISOString()
        const { data: conviteNovo, error: erroNovo } = await cliente
          .from('convites_retorno_cliente')
          .select('telefone')
          .eq('barbearia_id', barbeariaId)
          .eq('telefone', telefoneNovo)
          .maybeSingle()
        lancar(erroNovo)

        if (!conviteNovo) {
          const { error: erroInsert } = await cliente.from('convites_retorno_cliente').insert({
            barbearia_id: barbeariaId,
            telefone: telefoneNovo,
            cliente_nome: clienteNome,
            ultimo_servico: conviteAntigo.ultimo_servico,
            ultima_visita_data: conviteAntigo.ultima_visita_data,
            ultimo_envio_em: conviteAntigo.ultimo_envio_em,
            resposta: conviteAntigo.resposta,
            respondido_em: conviteAntigo.respondido_em,
            opt_out: conviteAntigo.opt_out,
            atualizado_em: agora,
          })
          lancar(erroInsert)
        } else {
          const { error: erroUpdate } = await cliente
            .from('convites_retorno_cliente')
            .update({
              cliente_nome: clienteNome,
              atualizado_em: agora,
            })
            .eq('barbearia_id', barbeariaId)
            .eq('telefone', telefoneNovo)
          lancar(erroUpdate)
        }

        const { error: erroDelete } = await cliente
          .from('convites_retorno_cliente')
          .delete()
          .eq('barbearia_id', barbeariaId)
          .eq('telefone', telefoneAtual)
        lancar(erroDelete)
      }

      return { agendamentosAtualizados }
    },

    async excluirAgendamentosAnterioresA(barbeariaId: string, dataLimite: string) {
      const { data, error } = await cliente
        .from('agendamentos')
        .delete()
        .eq('barbearia_id', barbeariaId)
        .lt('data', dataLimite)
        .select('id')
      lancar(error)
      return { excluidos: data?.length ?? 0 }
    },

    async anonimizarAvaliacoesAnterioresA(barbeariaId: string, dataLimite: string) {
      const { data: candidatas, error: erroBusca } = await cliente
        .from('avaliacoes_cliente')
        .select('id, cliente_nome, telefone, comentario')
        .eq('barbearia_id', barbeariaId)
        .lt('data_atendimento', dataLimite)
      lancar(erroBusca)

      const ids = (candidatas ?? [])
        .filter((item) => {
          const telefone = item.telefone as string | null
          const nome = String(item.cliente_nome ?? '')
          const comentario = String(item.comentario ?? '')
          return Boolean(telefone) || nome !== 'Cliente' || comentario.trim().length > 0
        })
        .map((item) => item.id as string)

      if (ids.length === 0) return { anonimizadas: 0 }

      const { data, error } = await cliente
        .from('avaliacoes_cliente')
        .update({
          cliente_nome: 'Cliente',
          telefone: null,
          comentario: '',
        })
        .eq('barbearia_id', barbeariaId)
        .in('id', ids)
        .select('id')
      lancar(error)
      return { anonimizadas: data?.length ?? 0 }
    },

    async excluirConvitesRetornoVencidos(barbeariaId: string, dataLimite: string) {
      const { data: convites, error: erroConvites } = await cliente
        .from('convites_retorno_cliente')
        .select('telefone, ultima_visita_data')
        .eq('barbearia_id', barbeariaId)
      lancar(erroConvites)

      const candidatos = (convites ?? []).filter((item) => {
        const visita = item.ultima_visita_data as string | null
        return !visita || visita < dataLimite
      })
      if (candidatos.length === 0) return { excluidos: 0 }

      const { data: ativos, error: erroAtivos } = await cliente
        .from('agendamentos')
        .select('telefone')
        .eq('barbearia_id', barbeariaId)
        .in(
          'telefone',
          candidatos.map((item) => item.telefone as string),
        )
      lancar(erroAtivos)

      const telefonesComAgenda = new Set(
        (ativos ?? []).map((item) => apenasDigitos(String(item.telefone ?? ''))),
      )

      let excluidos = 0
      for (const item of candidatos) {
        const telefone = apenasDigitos(String(item.telefone ?? ''))
        if (!telefone || telefonesComAgenda.has(telefone)) continue
        const { error } = await cliente
          .from('convites_retorno_cliente')
          .delete()
          .eq('barbearia_id', barbeariaId)
          .eq('telefone', telefone)
        lancar(error)
        excluidos += 1
      }

      return { excluidos }
    },

    async obterUsuarioAdminPorEmail(barbeariaId: string, email: string) {
      const normalizado = email.trim().toLowerCase()
      const lista = await consultarUsuariosAdmin(cliente, (consulta) =>
        consulta.eq('barbearia_id', barbeariaId).ilike('email', normalizado).maybeSingle(),
      )
      return lista.find((usuario) => usuario.email.trim().toLowerCase() === normalizado) ?? null
    },

    async obterUsuarioAdminPorId(barbeariaId: string, usuarioId: string) {
      const lista = await consultarUsuariosAdmin(cliente, (consulta) =>
        consulta.eq('barbearia_id', barbeariaId).eq('id', usuarioId).maybeSingle(),
      )
      return lista[0] ?? null
    },

    async listarUsuariosAdmin(barbeariaId: string) {
      return consultarUsuariosAdmin(cliente, (consulta) =>
        consulta.eq('barbearia_id', barbeariaId).order('email'),
      )
    },

    async listarUsuariosAdminPorEmail(email: string) {
      const normalizado = email.trim().toLowerCase()
      const lista = await consultarUsuariosAdmin(cliente, (consulta) =>
        consulta.ilike('email', normalizado),
      )
      return lista.filter((usuario) => usuario.email.trim().toLowerCase() === normalizado)
    },

    async criarUsuarioAdmin(barbeariaId: string, usuario: UsuarioAdmin) {
      const { error } = await cliente.from('usuarios_admin').insert({
        id: usuario.id,
        barbearia_id: barbeariaId,
        email: usuario.email.trim().toLowerCase(),
        nome: usuario.nome.trim(),
        senha_hash: usuario.senhaHash,
        papel: usuario.papel,
        ativo: usuario.ativo,
        profissional_id: usuario.profissionalId ?? null,
      })
      if (error) {
        if (error.code === '23505') {
          throw new Error('Já existe um usuário com este e-mail nesta barbearia.')
        }
        throw new Error(error.message)
      }
    },

    async atualizarSenhaUsuarioAdmin(barbeariaId: string, usuarioId: string, senhaHash: string) {
      const { error } = await cliente
        .from('usuarios_admin')
        .update({ senha_hash: senhaHash })
        .eq('barbearia_id', barbeariaId)
        .eq('id', usuarioId)
      lancar(error)
    },

    async atualizarBarbearia(
      barbeariaId: string,
      dados: { nome: string; subtitulo: string; logoUrl: string | null; ativa: boolean },
    ) {
      const { error } = await cliente
        .from('barbearias')
        .update({
          nome: dados.nome,
          subtitulo: dados.subtitulo,
          logo_url: dados.logoUrl,
          ativa: dados.ativa,
        })
        .eq('id', barbeariaId)
      lancar(error)
    },

    async registrarAuditoriaPlataforma(entrada) {
      const { error } = await cliente.from('auditoria_plataforma').insert({
        ator: entrada.ator,
        acao: entrada.acao,
        barbearia_id: entrada.barbeariaId,
        detalhes: entrada.detalhes ?? '',
      })
      if (error && (error.code === '42P01' || error.code === 'PGRST205')) {
        console.warn('[auditoria_plataforma] Tabela pendente de migration local.')
        return
      }
      lancar(error)
    },

    async listarAuditoriaPlataforma(limite = 50) {
      const { data, error } = await cliente
        .from('auditoria_plataforma')
        .select('id, ator, acao, barbearia_id, detalhes, criado_em')
        .order('criado_em', { ascending: false })
        .limit(Math.max(1, limite))
      if (error && (error.code === '42P01' || error.code === 'PGRST205')) {
        return []
      }
      lancar(error)
      return ((data ?? []) as Array<{
        id: string
        ator: string
        acao: string
        barbearia_id: string
        detalhes: string
        criado_em: string
      }>).map((linha) => ({
        id: linha.id,
        ator: linha.ator,
        acao: linha.acao as import('@/models/tipos').AcaoAuditoriaPlataforma,
        barbeariaId: linha.barbearia_id,
        detalhes: linha.detalhes ?? '',
        criadoEm: linha.criado_em,
      }))
    },

    async reivindicarLembretesPendentes(
      barbeariaId: string,
      inicioMinIso: string,
      inicioMaxIso: string,
      lockMinutos = 15,
    ) {
      const { data, error } = await cliente.rpc('reivindicar_lembretes_pendentes', {
        p_barbearia_id: barbeariaId,
        p_inicio_min: inicioMinIso,
        p_inicio_max: inicioMaxIso,
        p_lock_minutos: lockMinutos,
      })
      lancar(error)
      return ((data ?? []) as LinhaAgendamento[]).map(paraAgendamento)
    },

    async confirmarLembreteEnviado(barbeariaId: string, agendamentoId: string) {
      const { error } = await cliente
        .from('agendamentos')
        .update({
          lembrete_enviado_em: new Date().toISOString(),
          lembrete_lock_em: null,
        })
        .eq('barbearia_id', barbeariaId)
        .eq('id', agendamentoId)
      lancar(error)
    },

    async liberarLockLembrete(barbeariaId: string, agendamentoId: string) {
      const { error } = await cliente
        .from('agendamentos')
        .update({ lembrete_lock_em: null })
        .eq('barbearia_id', barbeariaId)
        .eq('id', agendamentoId)
        .is('lembrete_enviado_em', null)
      lancar(error)
    },

    async obterConviteRetorno(barbeariaId: string, telefone: string) {
      const digitos = apenasDigitos(telefone)
      const { data, error } = await cliente
        .from('convites_retorno_cliente')
        .select(
          'barbearia_id, telefone, cliente_nome, ultimo_servico, ultima_visita_data, ultimo_envio_em, resposta, respondido_em, opt_out',
        )
        .eq('barbearia_id', barbeariaId)
        .eq('telefone', digitos)
        .maybeSingle()
      lancar(error)
      if (!data) return null
      return paraConviteRetorno(data)
    },

    async registrarConviteRetornoEnviado(entrada: {
      barbeariaId: string
      telefone: string
      clienteNome: string
      ultimoServico?: string
      ultimaVisitaData?: string
    }) {
      const digitos = apenasDigitos(entrada.telefone)
      const agora = new Date().toISOString()
      const { error } = await cliente.from('convites_retorno_cliente').upsert(
        {
          barbearia_id: entrada.barbeariaId,
          telefone: digitos,
          cliente_nome: entrada.clienteNome.trim() || 'Cliente',
          ultimo_servico: entrada.ultimoServico ?? null,
          ultima_visita_data: entrada.ultimaVisitaData ?? null,
          ultimo_envio_em: agora,
          resposta: null,
          respondido_em: null,
          opt_out: false,
          atualizado_em: agora,
        },
        { onConflict: 'barbearia_id,telefone' },
      )
      lancar(error)
    },

    async registrarRespostaConviteRetorno(entrada: {
      telefone: string
      resposta: '1' | '2'
    }) {
      const digitos = apenasDigitos(entrada.telefone)
      const { data: candidatos, error: erroBusca } = await cliente
        .from('convites_retorno_cliente')
        .select(
          'barbearia_id, telefone, cliente_nome, ultimo_servico, ultima_visita_data, ultimo_envio_em, resposta, respondido_em, opt_out',
        )
        .eq('telefone', digitos)
        .order('ultimo_envio_em', { ascending: false })
        .limit(5)
      lancar(erroBusca)
      const alvo = (candidatos ?? []).find((item) => !item.resposta) ?? (candidatos ?? [])[0]
      if (!alvo) return null

      const agora = new Date().toISOString()
      const { data, error } = await cliente
        .from('convites_retorno_cliente')
        .update({
          resposta: entrada.resposta,
          respondido_em: agora,
          opt_out: entrada.resposta === '2',
          atualizado_em: agora,
        })
        .eq('barbearia_id', alvo.barbearia_id)
        .eq('telefone', digitos)
        .select(
          'barbearia_id, telefone, cliente_nome, ultimo_servico, ultima_visita_data, ultimo_envio_em, resposta, respondido_em, opt_out',
        )
        .maybeSingle()
      lancar(error)
      return data ? paraConviteRetorno(data) : null
    },

    async listarConvitesRetornoBarbearia(barbeariaId: string) {
      const { data, error } = await cliente
        .from('convites_retorno_cliente')
        .select(
          'barbearia_id, telefone, cliente_nome, ultimo_servico, ultima_visita_data, ultimo_envio_em, resposta, respondido_em, opt_out',
        )
        .eq('barbearia_id', barbeariaId)
        .order('ultimo_envio_em', { ascending: false })
      lancar(error)
      return ((data ?? []) as Parameters<typeof paraConviteRetorno>[0][]).map(paraConviteRetorno)
    },

    async registrarExecucaoAutomacaoWhatsapp(
      tipo: TipoAutomacaoWhatsapp,
      resumo: Record<string, unknown>,
    ) {
      const agora = new Date().toISOString()
      const { error } = await cliente.from('automacao_whatsapp_execucao').upsert(
        {
          tipo,
          executado_em: agora,
          resumo,
        },
        { onConflict: 'tipo' },
      )
      lancar(error)
    },

    async obterExecucaoAutomacaoWhatsapp(tipo: TipoAutomacaoWhatsapp) {
      const { data, error } = await cliente
        .from('automacao_whatsapp_execucao')
        .select('tipo, executado_em, resumo')
        .eq('tipo', tipo)
        .maybeSingle()
      lancar(error)
      if (!data) return null
      return paraExecucaoAutomacao(data)
    },

    async inserirAvaliacao(barbeariaId: string, avaliacao: AvaliacaoCliente) {
      const { data, error } = await cliente
        .from('avaliacoes_cliente')
        .insert({
          id: avaliacao.id,
          barbearia_id: barbeariaId,
          agendamento_id: avaliacao.agendamentoId ?? null,
          cliente_nome: avaliacao.clienteNome,
          telefone: avaliacao.telefone ? apenasDigitos(avaliacao.telefone) : null,
          profissional_id: avaliacao.profissionalId,
          profissional_nome: avaliacao.profissionalNome,
          nota: avaliacao.nota,
          comentario: avaliacao.comentario || '',
          data_atendimento: avaliacao.dataAtendimento,
          criado_em: avaliacao.criadoEm,
        })
        .select(CAMPOS_AVALIACAO)
        .maybeSingle()
      if (error) {
        if (error.code === '23505') throw new ErroAvaliacaoDuplicada()
        throw new Error(error.message)
      }
      if (!data) throw new Error('Não foi possível registrar a avaliação.')
      return paraAvaliacao(data)
    },

    async listarAvaliacoes(barbeariaId: string) {
      const { data, error } = await cliente
        .from('avaliacoes_cliente')
        .select(CAMPOS_AVALIACAO)
        .eq('barbearia_id', barbeariaId)
        .order('data_atendimento', { ascending: false })
        .order('criado_em', { ascending: false })
      lancar(error)
      return ((data ?? []) as Parameters<typeof paraAvaliacao>[0][]).map(paraAvaliacao)
    },

    async obterAvaliacaoPorAgendamento(barbeariaId: string, agendamentoId: string) {
      const { data, error } = await cliente
        .from('avaliacoes_cliente')
        .select(CAMPOS_AVALIACAO)
        .eq('barbearia_id', barbeariaId)
        .eq('agendamento_id', agendamentoId)
        .maybeSingle()
      lancar(error)
      return data ? paraAvaliacao(data) : null
    },

    async listarIdsAgendamentosAvaliados(barbeariaId: string, telefone: string) {
      const digitos = apenasDigitos(telefone)
      const { data, error } = await cliente
        .from('avaliacoes_cliente')
        .select('agendamento_id')
        .eq('barbearia_id', barbeariaId)
        .eq('telefone', digitos)
        .not('agendamento_id', 'is', null)
      lancar(error)
      return (data ?? [])
        .map((item) => item.agendamento_id as string | null)
        .filter((id): id is string => Boolean(id))
    },

    async verificarNomeNegocioEmUso(entrada: {
      nomeNegocio: string
      slugSugerido: string
    }): Promise<'nome_negocio' | 'slug' | null> {
      const nomeNorm = entrada.nomeNegocio.trim().toLowerCase()
      const slugNorm = entrada.slugSugerido.trim().toLowerCase()

      const [
        { data: barbearias, error: erroBarbearias },
        { data: solicitacoes, error: erroSolicitacoes },
      ] = await Promise.all([
        cliente.from('barbearias').select('id, slug, nome'),
        cliente
          .from('solicitacoes_cadastro')
          .select('nome_negocio, slug_sugerido, status')
          .neq('status', 'rejeitada'),
      ])

      lancar(erroBarbearias)
      lancar(erroSolicitacoes)

      if (
        (barbearias ?? []).some(
          (b: { nome: string }) => b.nome.trim().toLowerCase() === nomeNorm,
        ) ||
        (solicitacoes ?? []).some(
          (s: { nome_negocio: string }) => s.nome_negocio.trim().toLowerCase() === nomeNorm,
        )
      ) {
        return 'nome_negocio'
      }

      if (
        (barbearias ?? []).some(
          (b: { id: string; slug: string }) =>
            b.id.toLowerCase() === slugNorm || b.slug.toLowerCase() === slugNorm,
        ) ||
        (solicitacoes ?? []).some(
          (s: { slug_sugerido: string }) => s.slug_sugerido.trim().toLowerCase() === slugNorm,
        )
      ) {
        return 'slug'
      }

      return null
    },

    async verificarDuplicidadeCadastro(entrada: {
      email: string
      telefone: string
      nomeNegocio: string
      slugSugerido: string
    }): Promise<CampoDuplicidadeCadastro | null> {
      const emailNorm = entrada.email.trim().toLowerCase()
      const telefoneDigitos = apenasDigitos(entrada.telefone)
      const nomeNorm = entrada.nomeNegocio.trim().toLowerCase()
      const slugNorm = entrada.slugSugerido.trim().toLowerCase()

      const [
        { data: barbearias, error: erroBarbearias },
        { data: admins, error: erroAdmins },
        { data: configs, error: erroConfigs },
        { data: solicitacoes, error: erroSolicitacoes },
      ] = await Promise.all([
        cliente.from('barbearias').select('id, slug, nome'),
        cliente.from('usuarios_admin').select('email'),
        cliente.from('configuracao').select('telefone_contato'),
        cliente
          .from('solicitacoes_cadastro')
          .select('email, telefone, nome_negocio, slug_sugerido, status')
          .neq('status', 'rejeitada'),
      ])

      lancar(erroBarbearias)
      lancar(erroAdmins)
      lancar(erroConfigs)
      lancar(erroSolicitacoes)

      if (
        (admins ?? []).some((a: { email: string }) => a.email.trim().toLowerCase() === emailNorm) ||
        (solicitacoes ?? []).some(
          (s: { email: string }) => s.email.trim().toLowerCase() === emailNorm,
        )
      ) {
        return 'email'
      }

      if (
        (configs ?? []).some(
          (c: { telefone_contato: string | null }) =>
            apenasDigitos(c.telefone_contato ?? '') === telefoneDigitos,
        ) ||
        (solicitacoes ?? []).some(
          (s: { telefone: string }) => apenasDigitos(s.telefone) === telefoneDigitos,
        )
      ) {
        return 'telefone'
      }

      if (
        (barbearias ?? []).some(
          (b: { nome: string }) => b.nome.trim().toLowerCase() === nomeNorm,
        ) ||
        (solicitacoes ?? []).some(
          (s: { nome_negocio: string }) => s.nome_negocio.trim().toLowerCase() === nomeNorm,
        )
      ) {
        return 'nome_negocio'
      }

      if (
        (barbearias ?? []).some(
          (b: { id: string; slug: string }) =>
            b.id.toLowerCase() === slugNorm || b.slug.toLowerCase() === slugNorm,
        ) ||
        (solicitacoes ?? []).some(
          (s: { slug_sugerido: string }) => s.slug_sugerido.trim().toLowerCase() === slugNorm,
        )
      ) {
        return 'slug'
      }

      return null
    },

    async criarSolicitacaoCadastro(
      entrada: Omit<SolicitacaoCadastro, 'id' | 'criadoEm'> & { senhaHash: string },
    ): Promise<SolicitacaoCadastro> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .insert({
          status: entrada.status,
          pagamento_confirmado: entrada.pagamentoConfirmado,
          nome_responsavel: entrada.nomeResponsavel,
          telefone: entrada.telefone,
          cpf_cnpj: entrada.cpfCnpj,
          email: entrada.email,
          nome_negocio: entrada.nomeNegocio,
          slug_sugerido: entrada.slugSugerido,
          plano_interesse: entrada.planoInteresse,
          cupom_informado: entrada.cupomInformado,
          termos_aceitos: entrada.termosAceitos,
          termos_pendentes_publicacao: entrada.termosPendentesPublicacao,
          email_confirmado: entrada.emailConfirmado,
          email_confirmado_em: entrada.emailConfirmadoEm,
          senha_hash: entrada.senhaHash,
          barbearia_id: entrada.barbeariaId,
        })
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .single()

      if (error?.code === '23505') {
        const msg = (error.message ?? '').toLowerCase()
        if (msg.includes('email')) {
          throw new ErroSolicitacaoDuplicada('Já existe um cadastro ou solicitação com este e-mail.', 'email')
        }
        if (msg.includes('telefone')) {
          throw new ErroSolicitacaoDuplicada('Já existe um cadastro ou solicitação com este celular.', 'telefone')
        }
        if (msg.includes('nome')) {
          throw new ErroSolicitacaoDuplicada('Já existe um negócio ou solicitação com este nome.', 'nome_negocio')
        }
        if (msg.includes('slug')) {
          throw new ErroSolicitacaoDuplicada('Já existe uma barbearia ou solicitação com endereço semelhante.', 'slug')
        }
        throw new ErroSolicitacaoDuplicada()
      }
      lancar(error)

      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        cpf_cnpj: string | null
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        email_confirmado: boolean
        email_confirmado_em: string | null
        barbearia_id: string | null
        criado_em: string
      }

      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }
    },

    async listarDescadastrosComunicado(): Promise<string[]> {
      const { data, error } = await cliente.from('comunicados_descadastro').select('contato')
      lancar(error)
      return (data ?? []).map((linha: { contato: string }) => linha.contato)
    },

    async registrarDescadastroComunicado(contato: string, tipo: 'email' | 'telefone'): Promise<void> {
      const { error } = await cliente
        .from('comunicados_descadastro')
        .upsert({ contato, tipo }, { onConflict: 'contato' })
      lancar(error)
    },

    async listarSolicitacoesCadastro(limite = 50): Promise<SolicitacaoCadastro[]> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .order('criado_em', { ascending: false })
        .limit(Math.max(1, Math.min(200, limite)))
      lancar(error)
      return (
        (data ?? []) as Array<{
          id: string
          status: StatusSolicitacaoCadastro
          pagamento_confirmado: boolean
          nome_responsavel: string
          telefone: string
          cpf_cnpj: string | null
          email: string
          nome_negocio: string
          slug_sugerido: string
          plano_interesse: string | null
          cupom_informado: string | null
          termos_aceitos: boolean
          termos_pendentes_publicacao: boolean
          email_confirmado: boolean
          email_confirmado_em: string | null
          barbearia_id: string | null
          criado_em: string
        }>
      ).map((linha) => ({
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }))
    },

    async obterSolicitacaoCadastroPorId(id: string): Promise<SolicitacaoCadastro | null> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .eq('id', id)
        .maybeSingle()
      lancar(error)
      if (!data) return null
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        cpf_cnpj: string | null
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        email_confirmado: boolean
        email_confirmado_em: string | null
        barbearia_id: string | null
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }
    },

    async confirmarPagamentoSolicitacaoCadastro(
      id: string,
      ator: string,
    ): Promise<SolicitacaoCadastro> {
      const agora = new Date().toISOString()
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .update({
          pagamento_confirmado: true,
          pagamento_confirmado_em: agora,
          pagamento_confirmado_por: ator,
          atualizado_em: agora,
        })
        .eq('id', id)
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .single()
      lancar(error)
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        cpf_cnpj: string | null
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        email_confirmado: boolean
        email_confirmado_em: string | null
        barbearia_id: string | null
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }
    },

    async atualizarStatusSolicitacaoCadastro(
      id: string,
      status: StatusSolicitacaoCadastro,
    ): Promise<SolicitacaoCadastro> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .update({
          status,
          atualizado_em: new Date().toISOString(),
        })
        .eq('id', id)
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .single()
      lancar(error)
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        cpf_cnpj: string | null
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        email_confirmado: boolean
        email_confirmado_em: string | null
        barbearia_id: string | null
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }
    },

    async atualizarEmailSolicitacaoCadastro(
      id: string,
      email: string,
    ): Promise<SolicitacaoCadastro> {
      const agora = new Date().toISOString()
      const emailNorm = email.trim().toLowerCase()
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .update({
          email: emailNorm,
          email_confirmado: false,
          email_confirmado_em: null,
          atualizado_em: agora,
        })
        .eq('id', id)
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .single()

      if (error?.code === '23505') {
        throw new ErroSolicitacaoDuplicada(
          'Já existe um cadastro ou solicitação com este e-mail.',
          'email',
        )
      }
      lancar(error)
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        cpf_cnpj: string | null
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        email_confirmado: boolean
        email_confirmado_em: string | null
        barbearia_id: string | null
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }
    },

    async marcarEmailConfirmadoSolicitacaoCadastro(id: string): Promise<SolicitacaoCadastro> {
      const agora = new Date().toISOString()
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .update({
          email_confirmado: true,
          email_confirmado_em: agora,
          atualizado_em: agora,
        })
        .eq('id', id)
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .single()
      lancar(error)
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        cpf_cnpj: string | null
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        email_confirmado: boolean
        email_confirmado_em: string | null
        barbearia_id: string | null
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }
    },


    async obterSenhaHashSolicitacaoCadastro(id: string): Promise<string | null> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .select('senha_hash')
        .eq('id', id)
        .maybeSingle()
      lancar(error)
      const hash = (data as { senha_hash?: string | null } | null)?.senha_hash
      return hash?.trim() ? hash : null
    },

    async vincularBarbeariaSolicitacaoCadastro(
      id: string,
      barbeariaId: string,
    ): Promise<SolicitacaoCadastro> {
      const agora = new Date().toISOString()
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .update({
          barbearia_id: barbeariaId,
          status: 'aprovada',
          pagamento_confirmado: true,
          pagamento_confirmado_em: agora,
          atualizado_em: agora,
        })
        .eq('id', id)
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, cpf_cnpj, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, email_confirmado, email_confirmado_em, barbearia_id, criado_em',
        )
        .single()
      lancar(error)
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        cpf_cnpj: string | null
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        email_confirmado: boolean
        email_confirmado_em: string | null
        barbearia_id: string | null
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        cpfCnpj: linha.cpf_cnpj ?? '',
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        emailConfirmado: Boolean(linha.email_confirmado),
        emailConfirmadoEm: linha.email_confirmado_em ?? null,
        barbeariaId: linha.barbearia_id ?? null,
        criadoEm: linha.criado_em,
      }
    },


    async obterConfiguracaoInicial(barbeariaId: string): Promise<ConfiguracaoInicial | null> {
      const { data, error } = await cliente
        .from('configuracao_inicial')
        .select(
          'barbearia_id, etapa_atual, concluida, tipo_negocio, nome_negocio, tamanho_equipe, objetivos, whatsapp_clientes, endereco, dono_atende, equipe, servicos, expediente, atualizado_em, criado_em',
        )
        .eq('barbearia_id', barbeariaId)
        .maybeSingle()
      if (error && (error.code === '42P01' || error.code === 'PGRST205')) {
        console.warn('[configuracao_inicial] Tabela pendente de migration local.')
        return null
      }
      lancar(error)
      if (!data) return null
      return mapearConfiguracaoInicial(data as Parameters<typeof mapearConfiguracaoInicial>[0])
    },

    async salvarEtapaNegocioConfiguracaoInicial(
      barbeariaId: string,
      dados: DadosEtapaNegocio,
    ): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const { data: existente, error: erroLeitura } = await cliente
        .from('configuracao_inicial')
        .select('etapa_atual, concluida')
        .eq('barbearia_id', barbeariaId)
        .maybeSingle()
      if (erroLeitura && erroLeitura.code !== '42P01' && erroLeitura.code !== 'PGRST205') {
        lancar(erroLeitura)
      }
      const etapaExistente = Number(
        (existente as { etapa_atual?: number } | null)?.etapa_atual ?? 1,
      )
      const concluidaExistente = Boolean(
        (existente as { concluida?: boolean } | null)?.concluida,
      )
      const { data, error } = await cliente
        .from('configuracao_inicial')
        .upsert(
          {
            barbearia_id: barbeariaId,
            etapa_atual: etapaExistente > 2 ? etapaExistente : 2,
            concluida: concluidaExistente,
            tipo_negocio: dados.tipoNegocio,
            nome_negocio: dados.nomeNegocio.trim(),
            tamanho_equipe: dados.tamanhoEquipe,
            objetivos: dados.objetivos,
            atualizado_em: agora,
          },
          { onConflict: 'barbearia_id' },
        )
        .select(
          'barbearia_id, etapa_atual, concluida, tipo_negocio, nome_negocio, tamanho_equipe, objetivos, whatsapp_clientes, endereco, dono_atende, equipe, servicos, expediente, atualizado_em, criado_em',
        )
        .single()
      lancar(error)
      return mapearConfiguracaoInicial(data as Parameters<typeof mapearConfiguracaoInicial>[0])
    },


    async salvarEtapaLocalEquipeConfiguracaoInicial(
      barbeariaId: string,
      dados: DadosEtapaLocalEquipe,
    ): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const { data: existente, error: erroLeitura } = await cliente
        .from('configuracao_inicial')
        .select('etapa_atual')
        .eq('barbearia_id', barbeariaId)
        .maybeSingle()
      lancar(erroLeitura)
      const etapaExistente = Number(
        (existente as { etapa_atual?: number } | null)?.etapa_atual ?? 3,
      )
      const { data, error } = await cliente
        .from('configuracao_inicial')
        .update({
          etapa_atual: etapaExistente > 3 ? etapaExistente : 3,
          whatsapp_clientes: dados.whatsappClientes.trim() || null,
          endereco: dados.endereco.trim() || null,
          dono_atende: dados.donoAtende,
          equipe: dados.profissionais,
          atualizado_em: agora,
        })
        .eq('barbearia_id', barbeariaId)
        .select(
          'barbearia_id, etapa_atual, concluida, tipo_negocio, nome_negocio, tamanho_equipe, objetivos, whatsapp_clientes, endereco, dono_atende, equipe, servicos, expediente, atualizado_em, criado_em',
        )
        .single()
      lancar(error)
      return mapearConfiguracaoInicial(data as Parameters<typeof mapearConfiguracaoInicial>[0])
    },


    async salvarEtapaServicosHorariosConfiguracaoInicial(
      barbeariaId: string,
      dados: DadosEtapaServicosHorarios,
    ): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const { data, error } = await cliente
        .from('configuracao_inicial')
        .update({
          etapa_atual: 4,
          servicos: dados.servicos,
          expediente: dados.expediente,
          atualizado_em: agora,
        })
        .eq('barbearia_id', barbeariaId)
        .select(
          'barbearia_id, etapa_atual, concluida, tipo_negocio, nome_negocio, tamanho_equipe, objetivos, whatsapp_clientes, endereco, dono_atende, equipe, servicos, expediente, atualizado_em, criado_em',
        )
        .single()
      lancar(error)
      return mapearConfiguracaoInicial(data as Parameters<typeof mapearConfiguracaoInicial>[0])
    },

    async concluirConfiguracaoInicial(barbeariaId: string): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const { data, error } = await cliente
        .from('configuracao_inicial')
        .update({
          etapa_atual: 4,
          concluida: true,
          atualizado_em: agora,
        })
        .eq('barbearia_id', barbeariaId)
        .select(
          'barbearia_id, etapa_atual, concluida, tipo_negocio, nome_negocio, tamanho_equipe, objetivos, whatsapp_clientes, endereco, dono_atende, equipe, servicos, expediente, atualizado_em, criado_em',
        )
        .single()
      lancar(error)
      return mapearConfiguracaoInicial(data as Parameters<typeof mapearConfiguracaoInicial>[0])
    },

  }
}
