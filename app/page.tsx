import { PaginaInicial } from '@/components/pagina-inicial'
import { BARBEARIA_PADRAO_PUBLICA } from '@/lib/tenant'

export default function Page() {
  return <PaginaInicial barbearia={BARBEARIA_PADRAO_PUBLICA} />
}
