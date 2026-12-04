import type { SupabaseClient } from '@supabase/supabase-js'

import { ENDERECO_INICIAL, TELEFONE_CONTATO_INICIAL } from '@/constants/barbearia'
import type {
  Agendamento,
  Barbearia,
  DiaSemana,
  PapelAdmin,
  Profissional,
  RegistroOnboardingBarbearia,
  Servico,
  SolicitacaoCadastro,
  StatusAgendamento,
  StatusSolicitacaoCadastro,
  UsuarioAdmin,
} from '@/models/tipos'
import { DIAS_SEMANA } from '@/models/tipos'
import {
  type CampoDuplicidadeCadastro,
  ErroConflitoHorario,
  ErroIntegridadeTenant,
  ErroSlugDuplicado,
  ErroSolicitacaoDuplicada,
  type Expediente,
  type FiltroAgendamentosPeriodo,
  type Repositorio,
} from '@/storage/repositorio'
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
}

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
  }
}

/**
 * Implementação Supabase multiempresa. Usa a chave secret no servidor (que ignora RLS),
 * por isso TODA operação aplica filtro explícito por `barbearia_id`.
 * Só deve ser importada por código de servidor.
 */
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
        .single()
      lancar(error)
      if (!data) throw new Error('Configuração da barbearia não encontrada no banco.')
      return {
        intervaloMinutos: Number(data.intervalo_minutos),
        telefoneContato:
          typeof data.telefone_contato === 'string' && data.telefone_contato.trim()
            ? data.telefone_contato.trim()
            : TELEFONE_CONTATO_INICIAL,
        endereco:
          typeof data.endereco === 'string' && data.endereco.trim()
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
        .select('dia, aberto, inicio, fim')
        .eq('barbearia_id', barbeariaId)
      lancar(error)
      const expediente = {} as Expediente
      for (const linha of (data ?? []) as LinhaExpediente[]) {
        expediente[linha.dia] = {
          aberto: linha.aberto,
          inicio: hora(linha.inicio),
          fim: hora(linha.fim),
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

    async obterUsuarioAdminPorEmail(barbeariaId: string, email: string) {
      const normalizado = email.trim().toLowerCase()
      const { data, error } = await cliente
        .from('usuarios_admin')
        .select('id, barbearia_id, email, nome, senha_hash, papel, ativo')
        .eq('barbearia_id', barbeariaId)
        .ilike('email', normalizado)
        .maybeSingle()
      lancar(error)
      return data ? paraUsuarioAdmin(data as LinhaUsuarioAdmin) : null
    },

    async obterUsuarioAdminPorId(barbeariaId: string, usuarioId: string) {
      const { data, error } = await cliente
        .from('usuarios_admin')
        .select('id, barbearia_id, email, nome, senha_hash, papel, ativo')
        .eq('barbearia_id', barbeariaId)
        .eq('id', usuarioId)
        .maybeSingle()
      lancar(error)
      return data ? paraUsuarioAdmin(data as LinhaUsuarioAdmin) : null
    },

    async listarUsuariosAdmin(barbeariaId: string) {
      const { data, error } = await cliente
        .from('usuarios_admin')
        .select('id, barbearia_id, email, nome, senha_hash, papel, ativo')
        .eq('barbearia_id', barbeariaId)
        .order('email')
      lancar(error)
      return ((data ?? []) as LinhaUsuarioAdmin[]).map(paraUsuarioAdmin)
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
      entrada: Omit<SolicitacaoCadastro, 'id' | 'criadoEm'>,
    ): Promise<SolicitacaoCadastro> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .insert({
          status: entrada.status,
          pagamento_confirmado: entrada.pagamentoConfirmado,
          nome_responsavel: entrada.nomeResponsavel,
          telefone: entrada.telefone,
          email: entrada.email,
          nome_negocio: entrada.nomeNegocio,
          slug_sugerido: entrada.slugSugerido,
          plano_interesse: entrada.planoInteresse,
          cupom_informado: entrada.cupomInformado,
          termos_aceitos: entrada.termosAceitos,
          termos_pendentes_publicacao: entrada.termosPendentesPublicacao,
        })
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, criado_em',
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
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        criado_em: string
      }

      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        criadoEm: linha.criado_em,
      }
    },

    async listarSolicitacoesCadastro(limite = 50): Promise<SolicitacaoCadastro[]> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, criado_em',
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
          email: string
          nome_negocio: string
          slug_sugerido: string
          plano_interesse: string | null
          cupom_informado: string | null
          termos_aceitos: boolean
          termos_pendentes_publicacao: boolean
          criado_em: string
        }>
      ).map((linha) => ({
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        criadoEm: linha.criado_em,
      }))
    },

    async obterSolicitacaoCadastroPorId(id: string): Promise<SolicitacaoCadastro | null> {
      const { data, error } = await cliente
        .from('solicitacoes_cadastro')
        .select(
          'id, status, pagamento_confirmado, nome_responsavel, telefone, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, criado_em',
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
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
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
          'id, status, pagamento_confirmado, nome_responsavel, telefone, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, criado_em',
        )
        .single()
      lancar(error)
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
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
          'id, status, pagamento_confirmado, nome_responsavel, telefone, email, nome_negocio, slug_sugerido, plano_interesse, cupom_informado, termos_aceitos, termos_pendentes_publicacao, criado_em',
        )
        .single()
      lancar(error)
      const linha = data as {
        id: string
        status: StatusSolicitacaoCadastro
        pagamento_confirmado: boolean
        nome_responsavel: string
        telefone: string
        email: string
        nome_negocio: string
        slug_sugerido: string
        plano_interesse: string | null
        cupom_informado: string | null
        termos_aceitos: boolean
        termos_pendentes_publicacao: boolean
        criado_em: string
      }
      return {
        id: linha.id,
        status: linha.status,
        pagamentoConfirmado: linha.pagamento_confirmado,
        nomeResponsavel: linha.nome_responsavel,
        telefone: linha.telefone,
        email: linha.email,
        nomeNegocio: linha.nome_negocio,
        slugSugerido: linha.slug_sugerido,
        planoInteresse: linha.plano_interesse ?? null,
        cupomInformado: linha.cupom_informado,
        termosAceitos: linha.termos_aceitos,
        termosPendentesPublicacao: linha.termos_pendentes_publicacao,
        criadoEm: linha.criado_em,
      }
    },
  }
}
