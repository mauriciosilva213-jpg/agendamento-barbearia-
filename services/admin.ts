import { INTERVALO_MINUTOS, ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import type { Configuracao, Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { minutosDoHorario } from '@/utils/tempo'

export function obterConfiguracao(): Configuracao {
  return obterRepositorio().lerConfiguracao()
}

export function senhaConfere(senha: string): boolean {
  return senha.trim() === obterConfiguracao().senhaAdmin
}

export function salvarExpediente(
  expediente: Configuracao['expediente'],
): Resultado<Configuracao> {
  const normalizado = { ...expediente }

  for (const dia of ORDEM_DIAS) {
    const bloco = normalizado[dia]
    if (!bloco.aberto) {
      normalizado[dia] = { aberto: false, inicio: null, fim: null }
      continue
    }

    if (!bloco.inicio || !bloco.fim) {
      return { ok: false, mensagem: `Informe o início e o fim de ${ROTULO_DIA[dia]}.` }
    }
    if (minutosDoHorario(bloco.inicio) >= minutosDoHorario(bloco.fim)) {
      return { ok: false, mensagem: `O fim de ${ROTULO_DIA[dia]} precisa ser depois do início.` }
    }
  }

  const repositorio = obterRepositorio()
  const proxima: Configuracao = {
    ...repositorio.lerConfiguracao(),
    intervaloMinutos: INTERVALO_MINUTOS,
    expediente: normalizado,
  }
  repositorio.gravarConfiguracao(proxima)
  return { ok: true, valor: proxima }
}
