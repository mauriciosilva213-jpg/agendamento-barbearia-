import assert from 'node:assert/strict'

import {
  buscarPorTelefone,
  cancelarAgendamento,
  confirmarAgendamento,
  horariosDisponiveis,
  type NovaReserva,
} from '@/services/agenda'
import { salvarProfissional, listarProfissionaisAtivos } from '@/services/profissionais'
import { listarServicosAtivos, salvarServico } from '@/services/servicos'
import { definirRepositorio } from '@/storage'
import { criarRepositorioMemoria } from '@/storage/memoria'

// Relógio fixo: 30/11/2026 às 08:00 (hora local do aparelho).
const agora = new Date(2026, 10, 30, 8, 0, 0)
const dataAtual = '2026-11-30'
const horaAtual = '08:00'

function preparar() {
  definirRepositorio(criarRepositorioMemoria())
}

function reservar(parcial: Partial<NovaReserva> = {}) {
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
    dataAtual,
    horaAtual,
  )
}

async function principal() {
  preparar()
  const livre = await reservar()
  assert.equal(livre.ok, true)
  if (livre.ok) {
    assert.equal(livre.valor.status, 'Agendado')
    assert.equal(livre.valor.telefone, '24998179981')
  }

  preparar()
  await reservar()
  const conflito = await reservar({ horario: '09:00', clienteNome: 'Outro' })
  assert.equal(conflito.ok, false)

  preparar()
  await reservar()
  const cruza = await reservar({ servicoId: 'svc-corte-barba', horario: '08:30' })
  assert.equal(cruza.ok, false)

  preparar()
  const sessenta = await horariosDisponiveis('svc-corte-barba', 'pro-joao', '2026-12-02', agora)
  assert.equal(sessenta.includes('18:00'), true)
  assert.equal(sessenta.includes('18:30'), false)
  assert.equal(sessenta[0], '09:00')

  preparar()
  await reservar({ servicoId: 'svc-corte-barba', horario: '09:00' })
  const depoisDoCorte = await horariosDisponiveis(
    'svc-corte-masculino',
    'pro-joao',
    '2026-12-02',
    agora,
  )
  assert.equal(depoisDoCorte.includes('09:00'), false)
  assert.equal(depoisDoCorte.includes('09:30'), false)
  assert.equal(depoisDoCorte.includes('10:00'), true)

  preparar()
  const criado = await reservar()
  assert.equal(criado.ok, true)
  if (criado.ok) {
    const cancelado = await cancelarAgendamento(criado.valor.id, dataAtual, horaAtual)
    assert.equal(cancelado.ok, true)
  }
  const liberado = await horariosDisponiveis('svc-corte-masculino', 'pro-joao', '2026-12-02', agora)
  assert.equal(liberado.includes('09:00'), true)

  preparar()
  const passado = await confirmarAgendamento(
    {
      servicoId: 'svc-corte-masculino',
      profissionalId: 'pro-joao',
      data: '2026-11-30',
      horario: '07:30',
      clienteNome: 'André Souza',
      telefone: '24998179981',
    },
    dataAtual,
    horaAtual,
  )
  assert.equal(passado.ok, false)

  preparar()
  await salvarServico({
    id: 'svc-barba',
    nome: 'Barba',
    duracaoMinutos: 30,
    preco: 30,
    ativo: false,
  })
  await salvarProfissional({ id: 'pro-pedro', nome: 'Pedro', ativo: false })
  assert.equal((await listarServicosAtivos()).some((item) => item.id === 'svc-barba'), false)
  assert.equal(
    (await listarProfissionaisAtivos()).some((item) => item.id === 'pro-pedro'),
    false,
  )
  const reserva = await reservar()
  assert.equal(reserva.ok, true)
  if (reserva.ok) assert.equal(reserva.valor.servicoNome, 'Corte Masculino')

  preparar()
  await reservar({ telefone: '24998179981' })
  const porTelefone = await buscarPorTelefone('(24) 99817-9981')
  assert.equal(porTelefone.length, 1)

  preparar()
  const domingo = await horariosDisponiveis('svc-corte-masculino', 'pro-joao', '2026-12-06', agora)
  assert.deepEqual(domingo, [])

  console.log('regras ok')
}

principal().catch((erro) => {
  console.error(erro)
  process.exit(1)
})
