import assert from 'node:assert/strict'

import { GET as cronRetencaoGet } from '@/app/api/cron/retencao-lgpd/route'
import { BARBEARIA_PADRAO_ID } from '@/constants/barbearia'
import { listarAgenda } from '@/services/agenda'
import { dataLimiteRetencao, processarRetencaoLgpd } from '@/services/retencao-lgpd'
import { definirRepositorio, obterRepositorio } from '@/storage'
import { criarRepositorioMemoria } from '@/storage/memoria'
import { NextRequest } from 'next/server'

const agora = new Date(2026, 10, 30, 8, 0, 0)
const TENANT = BARBEARIA_PADRAO_ID

async function principal() {
  const repo = criarRepositorioMemoria()
  definirRepositorio(repo)

  assert.equal(dataLimiteRetencao(agora, 30), '2026-10-31')

  await repo.inserirAgendamento(TENANT, {
    id: 'ag-antigo-retencao',
    barbeariaId: TENANT,
    clienteNome: 'Cliente Antigo',
    telefone: '24990001111',
    servicoId: 'svc-corte-masculino',
    profissionalId: 'pro-joao',
    data: '2026-10-01',
    horario: '10:00',
    duracaoMinutos: 30,
    observacoes: 'deve sair',
    status: 'Concluído',
    criadoEm: '2026-10-01T10:00:00',
  })
  await repo.inserirAgendamento(TENANT, {
    id: 'ag-recente-retencao',
    barbeariaId: TENANT,
    clienteNome: 'Cliente Recente',
    telefone: '24990002222',
    servicoId: 'svc-corte-masculino',
    profissionalId: 'pro-joao',
    data: '2026-11-20',
    horario: '11:00',
    duracaoMinutos: 30,
    observacoes: '',
    status: 'Concluído',
    criadoEm: '2026-11-20T11:00:00',
  })
  await repo.inserirAvaliacao(TENANT, {
    id: 'av-antiga',
    agendamentoId: 'ag-antigo-retencao',
    clienteNome: 'Cliente Antigo',
    telefone: '24990001111',
    profissionalId: 'pro-joao',
    profissionalNome: 'João',
    nota: 5,
    comentario: 'otimo',
    dataAtendimento: '2026-10-01',
    criadoEm: '2026-10-01T12:00:00',
  })
  await repo.registrarConviteRetornoEnviado({
    barbeariaId: TENANT,
    telefone: '24990001111',
    clienteNome: 'Cliente Antigo',
    ultimaVisitaData: '2026-10-01',
  })

  const envAnterior = process.env.CRON_SECRET
  try {
    delete process.env.CRON_SECRET
    const resSemSegredo = await cronRetencaoGet(
      new NextRequest('http://localhost/api/cron/retencao-lgpd'),
    )
    assert.equal(resSemSegredo.status, 500)

    process.env.CRON_SECRET = 'segredo-cron-retencao-123'
    const resSemHeader = await cronRetencaoGet(
      new NextRequest('http://localhost/api/cron/retencao-lgpd'),
    )
    assert.equal(resSemHeader.status, 401)

    const resumo = await processarRetencaoLgpd(agora)
    assert.equal(resumo.dataLimite, '2026-10-31')
    assert.ok(resumo.agendamentosExcluidos >= 1)
    assert.ok(resumo.avaliacoesAnonimizadas >= 1)
    assert.ok(resumo.convitesExcluidos >= 1)

    const agenda = await listarAgenda(TENANT)
    assert.equal(
      agenda.some((item) => item.id === 'ag-antigo-retencao'),
      false,
    )
    assert.equal(
      agenda.some((item) => item.id === 'ag-recente-retencao'),
      true,
    )

    const antiga = (await obterRepositorio().listarAvaliacoes(TENANT)).find(
      (item) => item.id === 'av-antiga',
    )
    assert.equal(antiga?.clienteNome, 'Cliente')
    assert.equal(antiga?.telefone || '', '')
    assert.equal(antiga?.comentario, '')
    assert.equal(antiga?.nota, 5)
    assert.equal(await obterRepositorio().obterConviteRetorno(TENANT, '24990001111'), null)

    const resOk = await cronRetencaoGet(
      new NextRequest('http://localhost/api/cron/retencao-lgpd', {
        headers: { authorization: 'Bearer segredo-cron-retencao-123' },
      }),
    )
    assert.equal(resOk.status, 200)
    const corpo = (await resOk.json()) as { ok: boolean }
    assert.equal(corpo.ok, true)
  } finally {
    if (envAnterior === undefined) delete process.env.CRON_SECRET
    else process.env.CRON_SECRET = envAnterior
  }

  console.log('retencao-lgpd ok')
}

principal().catch((erro) => {
  console.error(erro)
  process.exit(1)
})
