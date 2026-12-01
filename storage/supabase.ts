import type { SupabaseClient } from '@supabase/supabase-js'

import { TELEFONE_CONTATO_INICIAL } from '@/constants/barbearia'
import type {
  Agendamento,
  DiaSemana,
  Profissional,
  Servico,
  StatusAgendamento,
} from '@/models/tipos'
import { DIAS_SEMANA } from '@/models/tipos'
import { ErroConflitoHorario, type Expediente, type Repositorio } from '@/storage/repositorio'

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
  cliente_nome: string
  telefone: string
  servico_id: string
  profissional_id: string
  data: string
  horario: string
  observacoes: string | null
  status: StatusAgendamento
  criado_em: string
}

/** O Postgres devolve time como "09:00:00". A aplicação trabalha com "09:00". */
function hora(valor: string | null): string | null {
  return valor ? valor.slice(0, 5) : null
}

function lancar(erro: { message: string } | null): void {
  if (erro) throw new Error(erro.message)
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

function paraAgendamento(linha: LinhaAgendamento): Agendamento {
  return {
    id: linha.id,
    clienteNome: linha.cliente_nome,
    telefone: linha.telefone,
    servicoId: linha.servico_id,
    profissionalId: linha.profissional_id,
    data: linha.data,
    horario: linha.horario.slice(0, 5),
    observacoes: linha.observacoes ?? '',
    status: linha.status,
    criadoEm: linha.criado_em,
  }
}

/**
 * Implementação Supabase. Usa a chave secret no servidor, que ignora RLS.
 * Só deve ser importada por código de servidor (app/acoes.ts e services).
 */
export function criarRepositorioSupabase(cliente: SupabaseClient): Repositorio {
  return {
    async listarServicos() {
      const { data, error } = await cliente
        .from('servicos')
        .select('id, nome, duracao_minutos, preco, ativo')
        .order('ordem')
        .order('nome')
      lancar(error)
      return ((data ?? []) as LinhaServico[]).map(paraServico)
    },

    async salvarServico(servico) {
      const { error } = await cliente.from('servicos').upsert({
        id: servico.id,
        nome: servico.nome,
        duracao_minutos: servico.duracaoMinutos,
        preco: servico.preco,
        ativo: servico.ativo,
      })
      lancar(error)
    },

    async listarProfissionais() {
      const { data, error } = await cliente
        .from('profissionais')
        .select('id, nome, ativo')
        .order('ordem')
        .order('nome')
      lancar(error)
      return ((data ?? []) as LinhaProfissional[]).map((linha) => ({
        id: linha.id,
        nome: linha.nome,
        ativo: linha.ativo,
      }))
    },

    async salvarProfissional(profissional: Profissional) {
      const { error } = await cliente.from('profissionais').upsert({
        id: profissional.id,
        nome: profissional.nome,
        ativo: profissional.ativo,
      })
      lancar(error)
    },

    async excluirProfissional(id: string) {
      const { error } = await cliente.from('profissionais').delete().eq('id', id)
      lancar(error)
    },

    async obterConfiguracao() {
      const { data, error } = await cliente
        .from('configuracao')
        .select('*')
        .eq('id', 1)
        .single()
      lancar(error)
      if (!data) throw new Error('Configuração da barbearia não encontrada no banco.')
      return {
        senhaAdmin: String(data.senha_admin),
        intervaloMinutos: Number(data.intervalo_minutos),
        telefoneContato:
          typeof data.telefone_contato === 'string' && data.telefone_contato.trim()
            ? data.telefone_contato.trim()
            : TELEFONE_CONTATO_INICIAL,
      }
    },

    async salvarTelefoneContato(telefone: string) {
      const { error } = await cliente
        .from('configuracao')
        .update({ telefone_contato: telefone })
        .eq('id', 1)
      lancar(error)
    },

    async listarExpediente() {
      const { data, error } = await cliente.from('expediente').select('dia, aberto, inicio, fim')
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

    async salvarExpediente(expediente) {
      const linhas = DIAS_SEMANA.map((dia) => {
        const bloco = expediente[dia]
        return {
          dia,
          aberto: bloco.aberto,
          inicio: bloco.aberto ? bloco.inicio : null,
          fim: bloco.aberto ? bloco.fim : null,
        }
      })
      const { error } = await cliente.from('expediente').upsert(linhas, { onConflict: 'dia' })
      lancar(error)
    },

    async listarAgendamentos() {
      const { data, error } = await cliente
        .from('agendamentos')
        .select(
          'id, cliente_nome, telefone, servico_id, profissional_id, data, horario, observacoes, status, criado_em',
        )
      lancar(error)
      return ((data ?? []) as LinhaAgendamento[]).map(paraAgendamento)
    },

    async inserirAgendamento(agendamento, duracaoMinutos) {
      const { error } = await cliente.from('agendamentos').insert({
        id: agendamento.id,
        cliente_nome: agendamento.clienteNome,
        telefone: agendamento.telefone,
        servico_id: agendamento.servicoId,
        profissional_id: agendamento.profissionalId,
        data: agendamento.data,
        horario: agendamento.horario,
        duracao_minutos: duracaoMinutos,
        observacoes: agendamento.observacoes || null,
        status: agendamento.status,
      })
      if (error) {
        if (error.code === '23P01') throw new ErroConflitoHorario()
        throw new Error(error.message)
      }
    },

    async atualizarStatus(id, status) {
      const { error } = await cliente.from('agendamentos').update({ status }).eq('id', id)
      lancar(error)
    },
  }
}
