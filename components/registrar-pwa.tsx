'use client'

import { useEffect } from 'react'

export function RegistrarPwa() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') return

    const registrar = () => {
      void navigator.serviceWorker.register('/sw.js').catch(() => {
        // instalação opcional
      })
    }

    if (document.readyState === 'complete') {
      registrar()
    } else {
      window.addEventListener('load', registrar, { once: true })
    }
  }, [])

  return null
}
