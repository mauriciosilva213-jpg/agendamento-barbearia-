import { Reserva } from '@/components/reserva'
import { BARBEARIA_PADRAO_PUBLICA } from '@/lib/tenant'

export default function AgendarPage() {
  return <Reserva barbearia={BARBEARIA_PADRAO_PUBLICA} />
}
