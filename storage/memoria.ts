import {
  BARBEARIA_PADRAO,
  BARBEARIA_PADRAO_ID,
  CONFIGURACAO_INICIAL,
  PROFISSIONAIS_INICIAIS,
  SERVICOS_INICIAIS,
} from '@/constants/barbearia'
import type {
  Agendamento,
  Barbearia,
  ConviteRetornoCliente,
  ExecucaoAutomacaoWhatsapp,
  Profissional,
  TipoAutomacaoWhatsapp,
  RegistroAuditoriaPlataforma,
  Servico,
  SolicitacaoCadastro,
  UsuarioAdmin,
} from '@/models/tipos'
import type {
  ConfiguracaoInicial,
  DadosEtapaLocalEquipe,
  DadosEtapaNegocio,
  DadosEtapaServicosHorarios,
} from '@/models/configuracao-inicial'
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
import { intervalosCruzam, minutosDoHorario } from '@/utils/tempo'

function copiar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T
}

const convitesRetorno = new Map<string, ConviteRetornoCliente>()
const execucoesAutomacao = new Map<TipoAutomacaoWhatsapp, ExecucaoAutomacaoWhatsapp>()
const avaliacoesPorBarbearia = new Map<string, AvaliacaoCliente[]>()

function chaveConvite(barbeariaId: string, telefone: string): string {
  return `${barbeariaId}::${apenasDigitos(telefone)}`
}

interface EstadoTenant {
  barbearia: Barbearia
  servicos: Servico[]
  profissionais: Profissional[]
  agendamentos: Agendamento[]
  lembreteEnviadoEm: Map<string, string>
  lembreteLockEm: Map<string, number>
  expediente: Expediente
  intervaloMinutos: number
  telefoneContato: string
  endereco: string
  usuariosAdmin: UsuarioAdmin[]
}

export interface RepositorioMemoria extends Repositorio {
  registrarBarbearia(
    barbearia: Barbearia,
    dados?: {
      servicos?: Servico[]
      profissionais?: Profissional[]
      expediente?: Expediente
      telefoneContato?: string
      endereco?: string
      usuariosAdmin?: UsuarioAdmin[]
    },
  ): void
  registrarUsuarioAdmin(usuario: UsuarioAdmin): void
}

function criarEstadoPadrao(barbearia: Barbearia): EstadoTenant {
  const ehPadrao = barbearia.id === BARBEARIA_PADRAO_ID
  return {
    barbearia: copiar(barbearia),
    servicos: ehPadrao ? copiar(SERVICOS_INICIAIS) : [],
    profissionais: ehPadrao ? copiar(PROFISSIONAIS_INICIAIS) : [],
    agendamentos: [],
    lembreteEnviadoEm: new Map(),
    lembreteLockEm: new Map(),
    expediente: copiar(CONFIGURACAO_INICIAL.expediente),
    intervaloMinutos: CONFIGURACAO_INICIAL.intervaloMinutos,
    telefoneContato: CONFIGURACAO_INICIAL.telefoneContato,
    endereco: CONFIGURACAO_INICIAL.endereco,
    usuariosAdmin: [],
  }
}

/** Repositório multiempresa em memória para validações futuras. Replica as regras do banco. */
export function criarRepositorioMemoria(): RepositorioMemoria {
  const tenants = new Map<string, EstadoTenant>([
    [BARBEARIA_PADRAO_ID, criarEstadoPadrao(BARBEARIA_PADRAO)],
  ])
  const auditoriaPlataforma: RegistroAuditoriaPlataforma[] = []
  const solicitacoesCadastro: SolicitacaoCadastro[] = []
  const descadastrosComunicado = new Set<string>()
  const senhasSolicitacaoCadastro = new Map<string, string>()
  const configuracoesIniciais = new Map<string, ConfiguracaoInicial>()

  function exigirTenant(barbeariaId: string): EstadoTenant {
    const estado = tenants.get(barbeariaId)
    if (!estado) throw new Error(`Barbearia '${barbeariaId}' não encontrada.`)
    return estado
  }

  return {
    registrarBarbearia(barbearia, dados) {
      if (barbearia.ficticia && barbearia.notificacoesAtivas) {
        throw new Error('Barbearia fictícia não pode ter notificações ativas.')
      }
      const estado = criarEstadoPadrao(barbearia)
      if (dados?.servicos) estado.servicos = copiar(dados.servicos)
      if (dados?.profissionais) estado.profissionais = copiar(dados.profissionais)
      if (dados?.expediente) estado.expediente = copiar(dados.expediente)
      if (dados?.telefoneContato) estado.telefoneContato = dados.telefoneContato
      if (dados?.endereco) estado.endereco = dados.endereco
      if (dados?.usuariosAdmin) estado.usuariosAdmin = copiar(dados.usuariosAdmin)
      tenants.set(barbearia.id, estado)
    },

    registrarUsuarioAdmin(usuario) {
      const estado = exigirTenant(usuario.barbeariaId)
      const emailNorm = usuario.email.trim().toLowerCase()
      const existente = estado.usuariosAdmin.findIndex(
        (u) => u.id === usuario.id || u.email.trim().toLowerCase() === emailNorm,
      )
      if (existente >= 0) estado.usuariosAdmin[existente] = copiar(usuario)
      else estado.usuariosAdmin.push(copiar(usuario))
    },

    async obterBarbeariaPorId(barbeariaId) {
      const estado = tenants.get(barbeariaId)
      return estado ? copiar(estado.barbearia) : null
    },

    async obterBarbeariaPorSlug(slug) {
      for (const estado of tenants.values()) {
        if (estado.barbearia.slug === slug) return copiar(estado.barbearia)
      }
      return null
    },

    async listarBarbearias() {
      return [...tenants.values()].map((estado) => copiar(estado.barbearia))
    },

    async listarBarbeariasElegiveisLembrete() {
      return [...tenants.values()]
        .map((estado) => estado.barbearia)
        .filter((b) => b.ativa && !b.ficticia && b.notificacoesAtivas)
        .map(copiar)
    },

    async criarBarbeariaOnboarding(registro) {
      const slug = registro.barbearia.slug
      for (const estado of tenants.values()) {
        if (estado.barbearia.id === slug || estado.barbearia.slug === slug) {
          throw new ErroSlugDuplicado()
        }
      }
      if (registro.barbearia.ficticia && registro.barbearia.notificacoesAtivas) {
        throw new Error('Barbearia fictícia não pode ter notificações ativas.')
      }

      const novoEstado: EstadoTenant = {
        barbearia: copiar(registro.barbearia),
        servicos: copiar(registro.servicos),
        profissionais: copiar(registro.profissionais),
        agendamentos: [],
        lembreteEnviadoEm: new Map(),
        lembreteLockEm: new Map(),
        expediente: copiar(registro.expediente),
        intervaloMinutos: registro.intervaloMinutos,
        telefoneContato: registro.telefoneContato,
        endereco: registro.endereco,
        usuariosAdmin: [
          {
            id: `usr-${slug}-1`,
            barbeariaId: registro.barbearia.id,
            email: registro.admin.email,
            nome: registro.admin.nome,
            senhaHash: registro.admin.senhaHash,
            papel: registro.admin.papel,
            ativo: true,
          },
        ],
      }
      tenants.set(registro.barbearia.id, novoEstado)
      return copiar(registro.barbearia)
    },

    async listarServicos(barbeariaId) {
      return copiar(exigirTenant(barbeariaId).servicos)
    },

    async obterServico(barbeariaId, id) {
      const encontrado = exigirTenant(barbeariaId).servicos.find((item) => item.id === id)
      return encontrado ? copiar(encontrado) : null
    },

    async salvarServico(barbeariaId, servico) {
      const estado = exigirTenant(barbeariaId)
      const indice = estado.servicos.findIndex((item) => item.id === servico.id)
      if (indice >= 0) estado.servicos[indice] = copiar(servico)
      else estado.servicos = [...estado.servicos, copiar(servico)]
    },

    async listarProfissionais(barbeariaId) {
      return copiar(exigirTenant(barbeariaId).profissionais)
    },

    async obterProfissional(barbeariaId, id) {
      const encontrado = exigirTenant(barbeariaId).profissionais.find((item) => item.id === id)
      return encontrado ? copiar(encontrado) : null
    },

    async salvarProfissional(barbeariaId, profissional) {
      const estado = exigirTenant(barbeariaId)
      const indice = estado.profissionais.findIndex((item) => item.id === profissional.id)
      if (indice >= 0) estado.profissionais[indice] = copiar(profissional)
      else estado.profissionais = [...estado.profissionais, copiar(profissional)]
    },

    async excluirProfissional(barbeariaId, id) {
      const estado = exigirTenant(barbeariaId)
      estado.profissionais = estado.profissionais.filter((item) => item.id !== id)
    },

    async obterConfiguracao(barbeariaId) {
      const estado = exigirTenant(barbeariaId)
      return {
        intervaloMinutos: estado.intervaloMinutos,
        telefoneContato: estado.telefoneContato,
        endereco: estado.endereco,
      }
    },

    async salvarTelefoneContato(barbeariaId, telefone) {
      exigirTenant(barbeariaId).telefoneContato = telefone
    },

    async salvarEndereco(barbeariaId, endereco) {
      exigirTenant(barbeariaId).endereco = endereco
    },

    async listarExpediente(barbeariaId) {
      return copiar(exigirTenant(barbeariaId).expediente)
    },

    async salvarExpediente(barbeariaId, proximo) {
      exigirTenant(barbeariaId).expediente = copiar(proximo)
    },

    async listarAgendamentos(barbeariaId) {
      return copiar(exigirTenant(barbeariaId).agendamentos)
    },

    async listarAgendamentosPorPeriodo(barbeariaId, filtro: FiltroAgendamentosPeriodo) {
      return copiar(
        exigirTenant(barbeariaId).agendamentos.filter((item) => {
          if (item.profissionalId !== filtro.profissionalId) return false
          if (item.data < filtro.dataInicio || item.data > filtro.dataFim) return false
          if (filtro.apenasAgendados && item.status !== 'Agendado') return false
          return true
        }),
      )
    },

    async listarAgendamentosPorTelefone(barbeariaId, telefone) {
      return copiar(
        exigirTenant(barbeariaId).agendamentos.filter((item) => item.telefone === telefone),
      )
    },

    async obterAgendamentoPorId(barbeariaId, id) {
      const encontrado = exigirTenant(barbeariaId).agendamentos.find((item) => item.id === id)
      return encontrado ? copiar(encontrado) : null
    },

    async profissionalPossuiAgendamentos(barbeariaId, profissionalId) {
      return exigirTenant(barbeariaId).agendamentos.some(
        (item) => item.profissionalId === profissionalId,
      )
    },

    async inserirAgendamento(barbeariaId, agendamento) {
      const estado = exigirTenant(barbeariaId)
      const servicoExiste = estado.servicos.some((item) => item.id === agendamento.servicoId)
      const profissionalExiste = estado.profissionais.some(
        (item) => item.id === agendamento.profissionalId,
      )
      if (!servicoExiste || !profissionalExiste) {
        throw new ErroIntegridadeTenant()
      }

      const inicio = minutosDoHorario(agendamento.horario)
      const cruza = estado.agendamentos.some(
        (item) =>
          item.status === 'Agendado' &&
          item.profissionalId === agendamento.profissionalId &&
          item.data === agendamento.data &&
          intervalosCruzam(
            inicio,
            inicio + agendamento.duracaoMinutos,
            minutosDoHorario(item.horario),
            minutosDoHorario(item.horario) + item.duracaoMinutos,
          ),
      )
      if (cruza && agendamento.status === 'Agendado') throw new ErroConflitoHorario()

      estado.agendamentos = [
        ...estado.agendamentos,
        copiar({ ...agendamento, barbeariaId }),
      ]
    },

    async atualizarStatus(barbeariaId, id, status) {
      const estado = exigirTenant(barbeariaId)
      estado.agendamentos = estado.agendamentos.map((item) =>
        item.id === id ? { ...item, status } : item,
      )
    },

    async atualizarContatoCliente(barbeariaId, entrada) {
      const estado = exigirTenant(barbeariaId)
      const telefoneAtual = apenasDigitos(entrada.telefoneAtual)
      const telefoneNovo = apenasDigitos(entrada.telefoneNovo)
      const clienteNome = entrada.clienteNome.trim() || 'Cliente'
      let agendamentosAtualizados = 0

      estado.agendamentos = estado.agendamentos.map((item) => {
        if (apenasDigitos(item.telefone) !== telefoneAtual) return item
        agendamentosAtualizados += 1
        return {
          ...item,
          telefone: telefoneNovo,
          clienteNome,
        }
      })

      if (telefoneAtual !== telefoneNovo) {
        const chaveAntiga = chaveConvite(barbeariaId, telefoneAtual)
        const chaveNova = chaveConvite(barbeariaId, telefoneNovo)
        const conviteAntigo = convitesRetorno.get(chaveAntiga)
        if (conviteAntigo) {
          const existenteNovo = convitesRetorno.get(chaveNova)
          if (!existenteNovo) {
            convitesRetorno.set(chaveNova, {
              ...conviteAntigo,
              telefone: telefoneNovo,
              clienteNome,
            })
          } else {
            convitesRetorno.set(chaveNova, {
              ...existenteNovo,
              clienteNome,
            })
          }
          convitesRetorno.delete(chaveAntiga)
        }
      } else {
        const convite = convitesRetorno.get(chaveConvite(barbeariaId, telefoneAtual))
        if (convite) {
          convitesRetorno.set(chaveConvite(barbeariaId, telefoneAtual), {
            ...convite,
            clienteNome,
          })
        }
      }

      return { agendamentosAtualizados }
    },

    async excluirAgendamentosAnterioresA(barbeariaId, dataLimite) {
      const estado = exigirTenant(barbeariaId)
      const antes = estado.agendamentos.length
      estado.agendamentos = estado.agendamentos.filter((item) => item.data >= dataLimite)
      for (const id of [...estado.lembreteEnviadoEm.keys()]) {
        if (!estado.agendamentos.some((item) => item.id === id)) {
          estado.lembreteEnviadoEm.delete(id)
          estado.lembreteLockEm.delete(id)
        }
      }
      return { excluidos: antes - estado.agendamentos.length }
    },

    async anonimizarAvaliacoesAnterioresA(barbeariaId, dataLimite) {
      exigirTenant(barbeariaId)
      const lista = avaliacoesPorBarbearia.get(barbeariaId) ?? []
      let anonimizadas = 0
      const atualizada = lista.map((item) => {
        if (item.dataAtendimento >= dataLimite) return item
        const jaAnonimo =
          !item.telefone && item.clienteNome === 'Cliente' && !(item.comentario ?? '').trim()
        if (jaAnonimo) return item
        anonimizadas += 1
        return {
          ...item,
          clienteNome: 'Cliente',
          telefone: '',
          comentario: '',
        }
      })
      avaliacoesPorBarbearia.set(barbeariaId, atualizada)
      return { anonimizadas }
    },

    async excluirConvitesRetornoVencidos(barbeariaId, dataLimite) {
      const estado = exigirTenant(barbeariaId)
      const telefonesComAgenda = new Set(
        estado.agendamentos.map((item) => apenasDigitos(item.telefone)),
      )
      let excluidos = 0
      for (const [chave, convite] of [...convitesRetorno.entries()]) {
        if (convite.barbeariaId !== barbeariaId) continue
        const visita = convite.ultimaVisitaData
        if (visita && visita >= dataLimite) continue
        const telefone = apenasDigitos(convite.telefone)
        if (telefonesComAgenda.has(telefone)) continue
        convitesRetorno.delete(chave)
        excluidos += 1
      }
      return { excluidos }
    },

    async obterUsuarioAdminPorEmail(barbeariaId, email) {
      const normalizado = email.trim().toLowerCase()
      const encontrado = exigirTenant(barbeariaId).usuariosAdmin.find(
        (u) => u.email.trim().toLowerCase() === normalizado,
      )
      return encontrado ? copiar(encontrado) : null
    },

    async obterUsuarioAdminPorId(barbeariaId, usuarioId) {
      const encontrado = exigirTenant(barbeariaId).usuariosAdmin.find((u) => u.id === usuarioId)
      return encontrado ? copiar(encontrado) : null
    },

    async listarUsuariosAdmin(barbeariaId) {
      return copiar(exigirTenant(barbeariaId).usuariosAdmin)
    },

    async listarUsuariosAdminPorEmail(email) {
      const normalizado = email.trim().toLowerCase()
      const encontrados: UsuarioAdmin[] = []
      for (const estado of tenants.values()) {
        for (const usuario of estado.usuariosAdmin) {
          if (usuario.email.trim().toLowerCase() === normalizado) {
            encontrados.push(copiar(usuario))
          }
        }
      }
      return encontrados
    },

    async criarUsuarioAdmin(barbeariaId, usuario) {
      const estado = exigirTenant(barbeariaId)
      const emailNorm = usuario.email.trim().toLowerCase()
      if (
        estado.usuariosAdmin.some((u) => u.email.trim().toLowerCase() === emailNorm)
      ) {
        throw new Error('Já existe um usuário com este e-mail nesta barbearia.')
      }
      estado.usuariosAdmin.push(
        copiar({
          ...usuario,
          barbeariaId,
          email: emailNorm,
          profissionalId: usuario.profissionalId ?? null,
        }),
      )
    },

    async atualizarSenhaUsuarioAdmin(barbeariaId, usuarioId, senhaHash) {
      const usuario = exigirTenant(barbeariaId).usuariosAdmin.find((u) => u.id === usuarioId)
      if (!usuario) throw new Error('Usuário administrador não encontrado nesta barbearia.')
      usuario.senhaHash = senhaHash
    },

    async atualizarBarbearia(barbeariaId, dados) {
      const estado = exigirTenant(barbeariaId)
      estado.barbearia = {
        ...estado.barbearia,
        nome: dados.nome,
        subtitulo: dados.subtitulo,
        logoUrl: dados.logoUrl,
        ativa: dados.ativa,
      }
    },

    async registrarAuditoriaPlataforma(entrada) {
      auditoriaPlataforma.unshift({
        id: `aud-${Date.now()}-${auditoriaPlataforma.length + 1}`,
        ator: entrada.ator,
        acao: entrada.acao,
        barbeariaId: entrada.barbeariaId,
        detalhes: entrada.detalhes ?? '',
        criadoEm: new Date().toISOString(),
      })
    },

    async listarAuditoriaPlataforma(limite = 50) {
      return copiar(auditoriaPlataforma.slice(0, Math.max(1, limite)))
    },

    async reivindicarLembretesPendentes(
      barbeariaId,
      inicioMinIso,
      inicioMaxIso,
      lockMinutos = 15,
    ) {
      const estado = tenants.get(barbeariaId)
      if (
        !estado ||
        !estado.barbearia.ativa ||
        estado.barbearia.ficticia ||
        !estado.barbearia.notificacoesAtivas
      ) {
        return []
      }

      const agoraMs = Date.now()
      const lockMs = Math.max(1, lockMinutos) * 60 * 1000
      const reivindicados: Agendamento[] = []

      for (const item of estado.agendamentos) {
        if (item.status !== 'Agendado') continue
        if (estado.lembreteEnviadoEm.has(item.id)) continue
        const travadoEm = estado.lembreteLockEm.get(item.id)
        if (travadoEm !== undefined && agoraMs - travadoEm < lockMs) continue

        const inicioStr = `${item.data}T${item.horario}:00`
        if (inicioStr > inicioMinIso && inicioStr <= inicioMaxIso) {
          estado.lembreteLockEm.set(item.id, agoraMs)
          reivindicados.push(copiar(item))
        }
      }

      return reivindicados
    },

    async confirmarLembreteEnviado(barbeariaId, agendamentoId) {
      const estado = exigirTenant(barbeariaId)
      estado.lembreteEnviadoEm.set(agendamentoId, new Date().toISOString())
      estado.lembreteLockEm.delete(agendamentoId)
    },

    async liberarLockLembrete(barbeariaId, agendamentoId) {
      const estado = exigirTenant(barbeariaId)
      if (!estado.lembreteEnviadoEm.has(agendamentoId)) {
        estado.lembreteLockEm.delete(agendamentoId)
      }
    },

    async obterConviteRetorno(barbeariaId, telefone) {
      const item = convitesRetorno.get(chaveConvite(barbeariaId, telefone))
      return item ? copiar(item) : null
    },

    async registrarConviteRetornoEnviado(entrada) {
      const telefone = apenasDigitos(entrada.telefone)
      const agora = new Date().toISOString()
      convitesRetorno.set(chaveConvite(entrada.barbeariaId, telefone), {
        barbeariaId: entrada.barbeariaId,
        telefone,
        clienteNome: entrada.clienteNome.trim() || 'Cliente',
        ultimoServico: entrada.ultimoServico ?? null,
        ultimaVisitaData: entrada.ultimaVisitaData ?? null,
        ultimoEnvioEm: agora,
        resposta: null,
        respondidoEm: null,
        optOut: false,
      })
    },

    async registrarRespostaConviteRetorno(entrada) {
      const telefone = apenasDigitos(entrada.telefone)
      const candidatos = [...convitesRetorno.values()]
        .filter((item) => item.telefone === telefone)
        .sort((a, b) => (b.ultimoEnvioEm ?? '').localeCompare(a.ultimoEnvioEm ?? ''))
      const alvo = candidatos.find((item) => !item.resposta) ?? candidatos[0]
      if (!alvo) return null
      const atualizado: ConviteRetornoCliente = {
        ...alvo,
        resposta: entrada.resposta,
        respondidoEm: new Date().toISOString(),
        optOut: entrada.resposta === '2',
      }
      convitesRetorno.set(chaveConvite(alvo.barbeariaId, telefone), atualizado)
      return copiar(atualizado)
    },

    async listarConvitesRetornoBarbearia(barbeariaId) {
      return [...convitesRetorno.values()]
        .filter((item) => item.barbeariaId === barbeariaId)
        .sort((a, b) => (b.ultimoEnvioEm ?? '').localeCompare(a.ultimoEnvioEm ?? ''))
        .map(copiar)
    },

    async registrarExecucaoAutomacaoWhatsapp(tipo, resumo) {
      execucoesAutomacao.set(tipo, {
        tipo,
        executadoEm: new Date().toISOString(),
        resumo: { ...resumo },
      })
    },

    async obterExecucaoAutomacaoWhatsapp(tipo) {
      const item = execucoesAutomacao.get(tipo)
      return item ? copiar(item) : null
    },

    async inserirAvaliacao(barbeariaId, avaliacao) {
      exigirTenant(barbeariaId)
      const lista = avaliacoesPorBarbearia.get(barbeariaId) ?? []
      if (
        avaliacao.agendamentoId &&
        lista.some((item) => item.agendamentoId === avaliacao.agendamentoId)
      ) {
        throw new ErroAvaliacaoDuplicada()
      }
      const gravada = copiar(avaliacao)
      avaliacoesPorBarbearia.set(barbeariaId, [gravada, ...lista])
      return copiar(gravada)
    },

    async listarAvaliacoes(barbeariaId) {
      exigirTenant(barbeariaId)
      return copiar(avaliacoesPorBarbearia.get(barbeariaId) ?? [])
    },

    async obterAvaliacaoPorAgendamento(barbeariaId, agendamentoId) {
      exigirTenant(barbeariaId)
      const encontrada = (avaliacoesPorBarbearia.get(barbeariaId) ?? []).find(
        (item) => item.agendamentoId === agendamentoId,
      )
      return encontrada ? copiar(encontrada) : null
    },

    async listarIdsAgendamentosAvaliados(barbeariaId, telefone) {
      exigirTenant(barbeariaId)
      const digitos = apenasDigitos(telefone)
      return (avaliacoesPorBarbearia.get(barbeariaId) ?? [])
        .filter(
          (item) =>
            item.agendamentoId &&
            item.telefone &&
            apenasDigitos(item.telefone) === digitos,
        )
        .map((item) => item.agendamentoId as string)
    },

    async verificarNomeNegocioEmUso(entrada): Promise<'nome_negocio' | 'slug' | null> {
      const nomeNorm = entrada.nomeNegocio.trim().toLowerCase()
      const slugNorm = entrada.slugSugerido.trim().toLowerCase()
      const solicitacoesAtivas = solicitacoesCadastro.filter((s) => s.status !== 'rejeitada')

      if (
        [...tenants.values()].some((estado) => estado.barbearia.nome.trim().toLowerCase() === nomeNorm) ||
        solicitacoesAtivas.some((s) => s.nomeNegocio.trim().toLowerCase() === nomeNorm)
      ) {
        return 'nome_negocio'
      }
      if (
        [...tenants.values()].some(
          (estado) =>
            estado.barbearia.id.toLowerCase() === slugNorm ||
            estado.barbearia.slug.toLowerCase() === slugNorm,
        ) ||
        solicitacoesAtivas.some((s) => s.slugSugerido.trim().toLowerCase() === slugNorm)
      ) {
        return 'slug'
      }
      return null
    },

    async verificarDuplicidadeCadastro(entrada): Promise<CampoDuplicidadeCadastro | null> {
      const emailNorm = entrada.email.trim().toLowerCase()
      const telefoneDigitos = apenasDigitos(entrada.telefone)
      const nomeNorm = entrada.nomeNegocio.trim().toLowerCase()
      const slugNorm = entrada.slugSugerido.trim().toLowerCase()

      const solicitacoesAtivas = solicitacoesCadastro.filter((s) => s.status !== 'rejeitada')

      for (const estado of tenants.values()) {
        if (estado.usuariosAdmin.some((u) => u.email.trim().toLowerCase() === emailNorm)) {
          return 'email'
        }
      }
      if (solicitacoesAtivas.some((s) => s.email.trim().toLowerCase() === emailNorm)) {
        return 'email'
      }

      for (const estado of tenants.values()) {
        if (apenasDigitos(estado.telefoneContato) === telefoneDigitos) {
          return 'telefone'
        }
      }
      if (solicitacoesAtivas.some((s) => apenasDigitos(s.telefone) === telefoneDigitos)) {
        return 'telefone'
      }

      for (const estado of tenants.values()) {
        if (estado.barbearia.nome.trim().toLowerCase() === nomeNorm) {
          return 'nome_negocio'
        }
      }
      if (solicitacoesAtivas.some((s) => s.nomeNegocio.trim().toLowerCase() === nomeNorm)) {
        return 'nome_negocio'
      }

      for (const estado of tenants.values()) {
        if (
          estado.barbearia.id.toLowerCase() === slugNorm ||
          estado.barbearia.slug.toLowerCase() === slugNorm
        ) {
          return 'slug'
        }
      }
      if (solicitacoesAtivas.some((s) => s.slugSugerido.trim().toLowerCase() === slugNorm)) {
        return 'slug'
      }

      return null
    },

    async criarSolicitacaoCadastro(entrada): Promise<SolicitacaoCadastro> {
      const duplicidade = await this.verificarDuplicidadeCadastro({
        email: entrada.email,
        telefone: entrada.telefone,
        nomeNegocio: entrada.nomeNegocio,
        slugSugerido: entrada.slugSugerido,
      })
      if (duplicidade) {
        throw new ErroSolicitacaoDuplicada(undefined, duplicidade)
      }

      const { senhaHash, ...resto } = entrada
      const criada: SolicitacaoCadastro = {
        ...resto,
        barbeariaId: resto.barbeariaId ?? null,
        id: `sol-${Date.now()}-${solicitacoesCadastro.length + 1}`,
        criadoEm: new Date().toISOString(),
      }
      solicitacoesCadastro.unshift(criada)
      senhasSolicitacaoCadastro.set(criada.id, senhaHash)
      return copiar(criada)
    },

    async listarSolicitacoesCadastro(limite = 50): Promise<SolicitacaoCadastro[]> {
      return copiar(solicitacoesCadastro.slice(0, Math.max(1, limite)))
    },

    async listarDescadastrosComunicado(): Promise<string[]> {
      return [...descadastrosComunicado]
    },

    async registrarDescadastroComunicado(contato: string): Promise<void> {
      descadastrosComunicado.add(contato)
    },

    async obterSolicitacaoCadastroPorId(id: string): Promise<SolicitacaoCadastro | null> {
      const encontrada = solicitacoesCadastro.find((item) => item.id === id)
      return encontrada ? copiar(encontrada) : null
    },

    async confirmarPagamentoSolicitacaoCadastro(id: string): Promise<SolicitacaoCadastro> {
      const encontrada = solicitacoesCadastro.find((item) => item.id === id)
      if (!encontrada) throw new Error('Solicitação de cadastro não encontrada.')
      encontrada.pagamentoConfirmado = true
      return copiar(encontrada)
    },

    async atualizarStatusSolicitacaoCadastro(id, status): Promise<SolicitacaoCadastro> {
      const encontrada = solicitacoesCadastro.find((item) => item.id === id)
      if (!encontrada) throw new Error('Solicitação de cadastro não encontrada.')
      if (status === 'aprovada' && !encontrada.pagamentoConfirmado) {
        throw new Error('Aprovação exige confirmação prévia de pagamento.')
      }
      encontrada.status = status
      return copiar(encontrada)
    },

    async atualizarEmailSolicitacaoCadastro(id, email): Promise<SolicitacaoCadastro> {
      const encontrada = solicitacoesCadastro.find((item) => item.id === id)
      if (!encontrada) throw new Error('Solicitação de cadastro não encontrada.')
      const emailNorm = email.trim().toLowerCase()
      const conflito = solicitacoesCadastro.find(
        (item) =>
          item.id !== id &&
          item.email.trim().toLowerCase() === emailNorm &&
          item.status !== 'rejeitada',
      )
      if (conflito) {
        throw new Error('Já existe um cadastro ou solicitação com este e-mail.')
      }
      encontrada.email = emailNorm
      encontrada.emailConfirmado = false
      encontrada.emailConfirmadoEm = null
      return copiar(encontrada)
    },

    async marcarEmailConfirmadoSolicitacaoCadastro(id): Promise<SolicitacaoCadastro> {
      const encontrada = solicitacoesCadastro.find((item) => item.id === id)
      if (!encontrada) throw new Error('Solicitação de cadastro não encontrada.')
      encontrada.emailConfirmado = true
      encontrada.emailConfirmadoEm = new Date().toISOString()
      return copiar(encontrada)
    },

    async obterSenhaHashSolicitacaoCadastro(id): Promise<string | null> {
      return senhasSolicitacaoCadastro.get(id) ?? null
    },

    async vincularBarbeariaSolicitacaoCadastro(id, barbeariaId): Promise<SolicitacaoCadastro> {
      const encontrada = solicitacoesCadastro.find((item) => item.id === id)
      if (!encontrada) throw new Error('Solicitação de cadastro não encontrada.')
      encontrada.barbeariaId = barbeariaId
      encontrada.status = 'aprovada'
      encontrada.pagamentoConfirmado = true
      return copiar(encontrada)
    },

    async obterConfiguracaoInicial(barbeariaId): Promise<ConfiguracaoInicial | null> {
      const atual = configuracoesIniciais.get(barbeariaId)
      return atual ? copiar(atual) : null
    },

    async salvarEtapaServicosHorariosConfiguracaoInicial(barbeariaId, dados): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const atual = configuracoesIniciais.get(barbeariaId)
      if (!atual) throw new Error('Conclua as etapas anteriores antes de continuar.')
      const salva: ConfiguracaoInicial = {
        ...atual,
        etapaAtual: 4,
        servicos: dados.servicos.map((item) => ({ ...item })),
        expediente: structuredClone(dados.expediente),
        atualizadoEm: agora,
      }
      configuracoesIniciais.set(barbeariaId, salva)
      return copiar(salva)
    },

    async salvarEtapaLocalEquipeConfiguracaoInicial(barbeariaId, dados): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const atual = configuracoesIniciais.get(barbeariaId)
      if (!atual) throw new Error('Conclua a etapa Negócio antes de continuar.')
      const salva: ConfiguracaoInicial = {
        ...atual,
        etapaAtual: atual.etapaAtual > 3 ? atual.etapaAtual : 3,
        whatsappClientes: dados.whatsappClientes.trim() || null,
        endereco: dados.endereco.trim() || null,
        donoAtende: dados.donoAtende,
        profissionais: dados.profissionais.map((item) => ({ ...item })),
        servicos: atual.servicos ? atual.servicos.map((item) => ({ ...item })) : [],
        expediente: atual.expediente ? structuredClone(atual.expediente) : null,
        atualizadoEm: agora,
      }
      configuracoesIniciais.set(barbeariaId, salva)
      return copiar(salva)
    },

    async salvarEtapaNegocioConfiguracaoInicial(barbeariaId, dados): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const atual = configuracoesIniciais.get(barbeariaId)
      const salva: ConfiguracaoInicial = {
        barbeariaId,
        etapaAtual: atual && atual.etapaAtual > 2 ? atual.etapaAtual : 2,
        concluida: atual?.concluida ?? false,
        tipoNegocio: dados.tipoNegocio,
        nomeNegocio: dados.nomeNegocio.trim(),
        tamanhoEquipe: dados.tamanhoEquipe,
        objetivos: [...dados.objetivos],
        whatsappClientes: atual?.whatsappClientes ?? null,
        endereco: atual?.endereco ?? null,
        donoAtende: atual?.donoAtende ?? true,
        profissionais: atual?.profissionais ? [...atual.profissionais] : [],
        servicos: atual?.servicos ? atual.servicos.map((item) => ({ ...item })) : [],
        expediente: atual?.expediente ? structuredClone(atual.expediente) : null,
        atualizadoEm: agora,
        criadoEm: atual?.criadoEm ?? agora,
      }
      configuracoesIniciais.set(barbeariaId, salva)
      return copiar(salva)
    },

    async concluirConfiguracaoInicial(barbeariaId): Promise<ConfiguracaoInicial> {
      const agora = new Date().toISOString()
      const atual = configuracoesIniciais.get(barbeariaId)
      if (!atual) throw new Error('Conclua as etapas anteriores antes de criar o painel.')
      const salva: ConfiguracaoInicial = {
        ...atual,
        etapaAtual: 4,
        concluida: true,
        atualizadoEm: agora,
      }
      configuracoesIniciais.set(barbeariaId, salva)
      return copiar(salva)
    },

  }
}
