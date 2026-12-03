import type { Metadata } from 'next'

import { Consulta } from '@/components/consulta'
import { BARBEARIA_PADRAO_PUBLICA } from '@/lib/tenant'

export const metadata: Metadata = {
  title: 'Meus horários | João Guilherme Barbearia',
}

export default function Page() {
  return <Consulta barbearia={BARBEARIA_PADRAO_PUBLICA} />
}
