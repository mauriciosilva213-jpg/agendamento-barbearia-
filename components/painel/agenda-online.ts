'use client'

import { useEffect, useState } from 'react'

import type { Configuracao, Profissional, Servico } from '@/models/tipos'

export type DisponibilidadeAgenda = {
  disponivel: boolean
  motivos: string[]
  servicosAtivos: number
  profissionaisAtivos: number
  diasAbertos: number
  /** O sistema publica um único link de agendamento por negócio. */
  linksAgendamentoAtivos: number
}

export function avaliarAgendaOnline(entrada: {
  servicos: Servico[]
  profissionais: Profissional[]
  expediente: Configuracao['expediente']
}): DisponibilidadeAgenda {
  const motivos: string[] = []
  const servicosAtivos = entrada.servicos.filter((servico) => servico.ativo && servico.duracaoMinutos > 0)
  const profissionaisAtivos = entrada.profissionais.filter((profissional) => profissional.ativo)
  const diasAbertos = Object.values(entrada.expediente).filter(
    (dia) => dia.aberto && dia.inicio && dia.fim,
  )

  if (servicosAtivos.length === 0) motivos.push('Nenhum serviço ativo com duração definida.')
  if (profissionaisAtivos.length === 0) motivos.push('Nenhum profissional ativo.')
  if (diasAbertos.length === 0) motivos.push('Nenhum dia de expediente aberto.')

  return {
    disponivel: motivos.length === 0,
    motivos,
    servicosAtivos: servicosAtivos.length,
    profissionaisAtivos: profissionaisAtivos.length,
    diasAbertos: diasAbertos.length,
    linksAgendamentoAtivos: motivos.length === 0 ? 1 : 0,
  }
}

/** Monta a URL absoluta no navegador. No primeiro render devolve só o caminho. */
export function useUrlPublica(caminho: string): string {
  const [origem, setOrigem] = useState('')

  useEffect(() => {
    setOrigem(window.location.origin)
  }, [])

  return origem ? `${origem}${caminho}` : caminho
}
