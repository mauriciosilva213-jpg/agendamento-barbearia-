import type { Metadata } from 'next'

import { Consulta } from '@/components/consulta'

export const metadata: Metadata = {
  title: 'Meus horários | Barbearia',
}

export default function Page() {
  return <Consulta />
}
