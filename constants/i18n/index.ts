import { AUTH_EN } from '@/constants/i18n/auth-en'
import { AUTH_PT } from '@/constants/i18n/auth-pt'
import { COMERCIAL_EN } from '@/constants/i18n/comercial-en'
import { COMERCIAL_PT } from '@/constants/i18n/comercial-pt'
import { VITRINE_EN } from '@/constants/i18n/vitrine-en'
import { VITRINE_PT } from '@/constants/i18n/vitrine-pt'
import {
  CHAVE_IDIOMA_STORAGE,
  IDIOMA_PADRAO,
  IDIOMAS,
  type DicionarioAuth,
  type DicionarioComercial,
  type DicionarioVitrine,
  type Idioma,
} from '@/constants/i18n/tipos'

export {
  CHAVE_IDIOMA_STORAGE,
  IDIOMA_PADRAO,
  IDIOMAS,
  type DicionarioAuth,
  type DicionarioComercial,
  type DicionarioVitrine,
  type Idioma,
}

const COMERCIAL: Record<Idioma, DicionarioComercial> = {
  'pt-BR': COMERCIAL_PT,
  en: COMERCIAL_EN,
}

const AUTH: Record<Idioma, DicionarioAuth> = {
  'pt-BR': AUTH_PT,
  en: AUTH_EN,
}

const VITRINE: Record<Idioma, DicionarioVitrine> = {
  'pt-BR': VITRINE_PT,
  en: VITRINE_EN,
}

export function dicionarioComercial(idioma: Idioma): DicionarioComercial {
  return COMERCIAL[idioma] ?? COMERCIAL[IDIOMA_PADRAO]
}

export function dicionarioAuth(idioma: Idioma): DicionarioAuth {
  return AUTH[idioma] ?? AUTH[IDIOMA_PADRAO]
}

export function dicionarioVitrine(idioma: Idioma): DicionarioVitrine {
  return VITRINE[idioma] ?? VITRINE[IDIOMA_PADRAO]
}

export function normalizarIdioma(valor?: string | null): Idioma {
  if (valor === 'en' || valor === 'en-US' || valor === 'en-GB') return 'en'
  if (valor === 'pt' || valor === 'pt-BR' || valor === 'pt-PT') return 'pt-BR'
  return IDIOMA_PADRAO
}

export function htmlLang(idioma: Idioma): string {
  return idioma === 'en' ? 'en' : 'pt-BR'
}
