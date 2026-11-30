import type { Configuracao, Profissional, Servico } from '@/models/tipos'
import { DIAS_SEMANA, type DiaSemana } from '@/models/tipos'

export const CHAVES = {
  servicos: 'barbershop_services',
  profissionais: 'barbershop_professionals',
  agendamentos: 'barbershop_appointments',
  configuracao: 'barbershop_settings',
  sessaoAdmin: 'barbershop_admin_session',
} as const

export const SENHA_INICIAL = '1234'
export const INTERVALO_MINUTOS = 30 as const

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
  senhaAdmin: SENHA_INICIAL,
  intervaloMinutos: INTERVALO_MINUTOS,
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
