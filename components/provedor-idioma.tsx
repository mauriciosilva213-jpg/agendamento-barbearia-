'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  CHAVE_IDIOMA_STORAGE,
  dicionarioAuth,
  dicionarioComercial,
  dicionarioVitrine,
  htmlLang,
  IDIOMA_PADRAO,
  normalizarIdioma,
  type DicionarioAuth,
  type DicionarioComercial,
  type DicionarioVitrine,
  type Idioma,
} from '@/constants/i18n'

type ContextoIdioma = {
  idioma: Idioma
  setIdioma: (idioma: Idioma) => void
  t: DicionarioComercial
  auth: DicionarioAuth
  vitrine: DicionarioVitrine
}

const IdiomaContext = createContext<ContextoIdioma | null>(null)

export function ProvedorIdioma({ children }: { children: ReactNode }) {
  const [idioma, setIdiomaEstado] = useState<Idioma>(IDIOMA_PADRAO)

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(CHAVE_IDIOMA_STORAGE)
      if (salvo) {
        setIdiomaEstado(normalizarIdioma(salvo))
        return
      }
      const navegador = window.navigator.language
      if (navegador.toLowerCase().startsWith('en')) {
        setIdiomaEstado('en')
      }
    } catch {
      // storage indisponível
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = htmlLang(idioma)
  }, [idioma])

  const setIdioma = useCallback((proximo: Idioma) => {
    setIdiomaEstado(proximo)
    try {
      window.localStorage.setItem(CHAVE_IDIOMA_STORAGE, proximo)
    } catch {
      // ignore
    }
  }, [])

  const valor = useMemo(
    () => ({
      idioma,
      setIdioma,
      t: dicionarioComercial(idioma),
      auth: dicionarioAuth(idioma),
      vitrine: dicionarioVitrine(idioma),
    }),
    [idioma, setIdioma],
  )

  return <IdiomaContext.Provider value={valor}>{children}</IdiomaContext.Provider>
}

export function useIdioma() {
  const ctx = useContext(IdiomaContext)
  if (!ctx) {
    throw new Error('useIdioma deve ser usado dentro de ProvedorIdioma.')
  }
  return ctx
}
