import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'BarberGold Gestão Inteligente',
    short_name: 'BarberGold',
    description:
      'Gestão e agendamento para barbearias, salões e clínicas de estética.',
    start_url: '/para-barbearias',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#302D2B',
    theme_color: '#302D2B',
    lang: 'pt-BR',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/brand/barbergold-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/barbergold-icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/barbergold-icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/brand/barbergold-apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  }
}
