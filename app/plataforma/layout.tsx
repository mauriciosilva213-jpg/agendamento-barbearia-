import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Plataforma BarberGold',
  description: 'Área restrita do administrador da plataforma BarberGold.',
  robots: { index: false, follow: false },
}

export default function LayoutPlataforma({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
