import type { Metadata } from 'next'

import { PainelAdmin } from '@/components/painel-admin'
import { BARBEARIA_PADRAO_PUBLICA } from '@/lib/tenant'

export const metadata: Metadata = {
  title: 'Administração | João Guilherme Barbearia',
}

export default function Page() {
  return <PainelAdmin barbearia={BARBEARIA_PADRAO_PUBLICA} />
}
