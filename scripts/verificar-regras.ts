import assert from 'node:assert/strict'

import { definirRepositorio } from '../storage/index'
import { criarRepositorioMemoria } from '../storage/memoria'
import { confirmarAgendamento, cancelarAgendamento, horariosDisponiveis } from '../services/agenda'
import { salvarServico, listarServicosAtivos } from '../services/servicos'
import { salvarProfissional } from '../services/profissionais'
import { listarProfissionaisAtivos } from '../services/profissionais'

const agora = new Date(2026, 10, 30, 8, 0, 0)

function preparar() {
  definirRepositorio(criarRepositorioMemoria())
}

function reservar(parcial: Partial<Parameters<typeof confirmarAgendamento>[0]> = {}) {
  return confirmarAgendamento(
    {
      servicoId: 'svc-corte-masculino',
      profissionalId: 'pro-joao',
      data: '2026-12-02',
      horario: '09:00',
      clienteNome: 'André Souza',
      telefone: '(24) 99817-9981',
      ...parcial,
    },
    agora,
  )
}

preparar()
const livre = reservar()
assert.equal(livre.ok, true)
if (livre.ok) assert.equal(livre.valor.status, 'Agendado')
assert.equal(livre.ok && livre.valor.telefone, '24998179981')

preparar()
reservar()
const conflito = reservar({ horario: '09:00', clienteNome: 'Outro' })
assert.equal(conflito.ok, false)

preparar()
reservar()
const cruza = reservar({ servicoId: 'svc-corte-barba', horario: '08:30' })
assert.equal(cruza.ok, false)

preparar()
const sessenta = horariosDisponiveis('svc-corte-barba', 'pro-joao', '2026-12-02', agora)
assert.equal(sessenta.includes('18:00'), true)
assert.equal(sessenta.includes('18:30'), false)
assert.equal(sessenta[0], '09:00')

preparar()
reservar({ servicoId: 'svc-corte-barba', horario: '09:00' })
const depoisDoCorte = horariosDisponiveis('svc-corte-masculino', 'pro-joao', '2026-12-02', agora)
assert.equal(depoisDoCorte.includes('09:00'), false)
assert.equal(depoisDoCorte.includes('09:30'), false)
assert.equal(depoisDoCorte.includes('10:00'), true)

preparar()
const criado = reservar()
assert.equal(criado.ok, true)
if (criado.ok) {
  const cancelado = cancelarAgendamento(criado.valor.id, agora)
  assert.equal(cancelado.ok, true)
}
const liberado = horariosDisponiveis('svc-corte-masculino', 'pro-joao', '2026-12-02', agora)
assert.equal(liberado.includes('09:00'), true)

preparar()
const passado = confirmarAgendamento(
  {
    servicoId: 'svc-corte-masculino',
    profissionalId: 'pro-joao',
    data: '2026-11-30',
    horario: '07:30',
    clienteNome: 'André Souza',
    telefone: '24998179981',
  },
  agora,
)
assert.equal(passado.ok, false)

preparar()
salvarServico({
  id: 'svc-barba',
  nome: 'Barba',
  duracaoMinutos: 30,
  preco: 30,
  ativo: false,
})
salvarProfissional({ id: 'pro-pedro', nome: 'Pedro', ativo: false })
assert.equal(listarServicosAtivos().some((item) => item.id === 'svc-barba'), false)
assert.equal(listarProfissionaisAtivos().some((item) => item.id === 'pro-pedro'), false)
const reserva = reservar()
assert.equal(reserva.ok, true)
if (reserva.ok) assert.equal(reserva.valor.servicoNome, 'Corte Masculino')

const domingo = horariosDisponiveis('svc-corte-masculino', 'pro-joao', '2026-12-06', agora)
assert.deepEqual(domingo, [])

console.log('regras ok')
