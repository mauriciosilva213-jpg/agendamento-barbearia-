import type { Barbearia, Configuracao, Profissional, Servico } from '@/models/tipos'
import { DIAS_SEMANA, type DiaSemana } from '@/models/tipos'

export const BARBEARIA_PADRAO_ID = 'joao-guilherme' as const
/** Demo pública em produção (romulo-barber existe só no seed local). */
export const ROTA_CLIENTE_DEMO = `/b/${BARBEARIA_PADRAO_ID}` as const
export const INTERVALO_MINUTOS = 30
export const TELEFONE_CONTATO_INICIAL = '+55 24 99841-9361' as const
export const ENDERECO_INICIAL =
  'Rua Assembléia de Deus, 55, Núcleo Rua 3 A, Volta Redonda RJ, 27273-200, Brasil' as const

export const BARBEARIA_PADRAO: Barbearia = {
  id: BARBEARIA_PADRAO_ID,
  slug: BARBEARIA_PADRAO_ID,
  nome: 'João Guilherme Barbearia',
  subtitulo: 'João Guilherme · Barbearia',
  logoUrl: '/logo-jg-barbearia.png',
  ficticia: false,
  notificacoesAtivas: true,
  ativa: true,
}

export const ROTULO_DIA: Record<DiaSemana, string> = {
  segunda: 'Segunda-feira',
  terca: 'Terça-feira',
  quarta: 'Quarta-feira',
  quinta: 'Quinta-feira',
  sexta: 'Sexta-feira',
  sabado: 'Sábado',
  domingo: 'Domingo',
}

export const SERVICOS_INICIAIS: Servico[] = [
  { id: 'svc-corte-masculino', nome: 'Corte Masculino', duracaoMinutos: 30, preco: 45, ativo: true },
  { id: 'svc-barba', nome: 'Barba', duracaoMinutos: 30, preco: 30, ativo: true },
  { id: 'svc-corte-barba', nome: 'Corte + Barba', duracaoMinutos: 60, preco: 70, ativo: true },
  { id: 'svc-sobrancelha', nome: 'Sobrancelha', duracaoMinutos: 30, preco: 20, ativo: true },
  { id: 'svc-pigmentacao', nome: 'Pigmentação', duracaoMinutos: 30, preco: 50, ativo: true },
  { id: 'svc-corte-maquina', nome: 'Corte com Máquina', duracaoMinutos: 30, preco: 35, ativo: true },
  { id: 'svc-pezinho', nome: 'Pezinho', duracaoMinutos: 15, preco: 15, ativo: true },
  { id: 'svc-reflexo', nome: 'Reflexo', duracaoMinutos: 60, preco: 90, ativo: true },
  { id: 'svc-nevou-corte', nome: 'Nevou + Corte', duracaoMinutos: 90, preco: 120, ativo: true },
  { id: 'svc-cafanhaque', nome: 'Cafanhaque', duracaoMinutos: 30, preco: 25, ativo: true },
  { id: 'svc-pigmentacao-colorida', nome: 'Pigmentação Colorida', duracaoMinutos: 45, preco: 80, ativo: true },
]

export const PROFISSIONAIS_INICIAIS: Profissional[] = [
  { id: 'pro-joao', nome: 'João', ativo: true },
  { id: 'pro-carlos', nome: 'Carlos', ativo: true },
  { id: 'pro-pedro', nome: 'Pedro', ativo: true },
]

function diaUtil(inicio: string, fim: string) {
  return { aberto: true, inicio, fim }
}

export const CONFIGURACAO_INICIAL: Configuracao = {
  intervaloMinutos: INTERVALO_MINUTOS,
  telefoneContato: TELEFONE_CONTATO_INICIAL,
  endereco: ENDERECO_INICIAL,
  expediente: {
    segunda: diaUtil('09:00', '19:00'),
    terca: diaUtil('09:00', '19:00'),
    quarta: diaUtil('09:00', '19:00'),
    quinta: diaUtil('09:00', '19:00'),
    sexta: diaUtil('09:00', '19:00'),
    sabado: diaUtil('08:00', '17:00'),
    domingo: { aberto: false, inicio: null, fim: null },
  },
}

export const ORDEM_DIAS = DIAS_SEMANA
