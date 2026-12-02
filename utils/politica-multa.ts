export const CHAVE_POLITICA_MULTA = 'barbershop_politica_multa'

export interface PoliticaMultaCancelamento {
  ativa: boolean
  horasAntecedencia: number
  percentual: number
}

export const POLITICA_MULTA_PADRAO: PoliticaMultaCancelamento = {
  ativa: true,
  horasAntecedencia: 1,
  percentual: 50,
}

export function lerPoliticaMulta(): PoliticaMultaCancelamento {
  if (typeof window === 'undefined') return POLITICA_MULTA_PADRAO
  try {
    const salvo = window.localStorage.getItem(CHAVE_POLITICA_MULTA)
    if (!salvo) return POLITICA_MULTA_PADRAO
    const dados = JSON.parse(salvo) as Partial<PoliticaMultaCancelamento>
    const ativa = typeof dados.ativa === 'boolean' ? dados.ativa : POLITICA_MULTA_PADRAO.ativa
    const horas = Number(dados.horasAntecedencia)
    const percentual = Number(dados.percentual)
    return {
      ativa,
      horasAntecedencia:
        Number.isFinite(horas) && horas >= 0 && horas <= 48
          ? horas
          : POLITICA_MULTA_PADRAO.horasAntecedencia,
      percentual:
        Number.isFinite(percentual) && percentual >= 0 && percentual <= 100
          ? percentual
          : POLITICA_MULTA_PADRAO.percentual,
    }
  } catch {
    return POLITICA_MULTA_PADRAO
  }
}

export function salvarPoliticaMulta(politica: PoliticaMultaCancelamento): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CHAVE_POLITICA_MULTA, JSON.stringify(politica))
  } catch {
    // ignora erro de escrita no storage
  }
}
