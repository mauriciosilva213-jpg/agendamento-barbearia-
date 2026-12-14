import { COMERCIAL_EN } from '@/constants/i18n/comercial-en'
import { COMERCIAL_PT } from '@/constants/i18n/comercial-pt'
import {
  CHAVE_IDIOMA_STORAGE,
  IDIOMA_PADRAO,
  IDIOMAS,
  type DicionarioComercial,
  type Idioma,
} from '@/constants/i18n/tipos'

export {
  CHAVE_IDIOMA_STORAGE,
  IDIOMA_PADRAO,
  IDIOMAS,
  type DicionarioComercial,
  type Idioma,
}

const DICIONARIOS: Record<Idioma, DicionarioComercial> = {
  'pt-BR': COMERCIAL_PT,
  en: COMERCIAL_EN,
}

export function dicionarioComercial(idioma: Idioma): DicionarioComercial {
  return DICIONARIOS[idioma] ?? DICIONARIOS[IDIOMA_PADRAO]
}

export function normalizarIdioma(valor?: string | null): Idioma {
  if (valor === 'en' || valor === 'en-US' || valor === 'en-GB') return 'en'
  if (valor === 'pt' || valor === 'pt-BR' || valor === 'pt-PT') return 'pt-BR'
  return IDIOMA_PADRAO
}

export function htmlLang(idioma: Idioma): string {
  return idioma === 'en' ? 'en' : 'pt-BR'
}
