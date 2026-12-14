import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Montserrat } from 'next/font/google'

import { AssistenteBarberGold } from '@/components/assistente-barbergold'
import { Cabecalho } from '@/components/cabecalho'
import { ProvedorIdioma } from '@/components/provedor-idioma'
import { RegistrarPwa } from '@/components/registrar-pwa'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-montserrat',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'João Guilherme Barbearia | Agendamento',
  description: 'Agende seu corte de cabelo na João Guilherme Barbearia de forma rápida e prática.',
  applicationName: 'BarberGold',
  generator: 'v0.app',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BarberGold',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      {
        url: '/brand/barbergold-favicon.png',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        url: '/brand/barbergold-icon.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
    apple: '/brand/barbergold-apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#302D2B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="font-sans antialiased">
        <ProvedorIdioma>
          <Cabecalho />
          {children}
          <AssistenteBarberGold />
          <RegistrarPwa />
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </ProvedorIdioma>
      </body>
    </html>
  )
}
