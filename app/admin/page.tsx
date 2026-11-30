import type { Metadata } from 'next'

import { PainelAdmin } from '@/components/painel-admin'

export const metadata: Metadata = {
  title: 'Administração | Barbearia',
}

export default function Page() {
  return <PainelAdmin />
}
