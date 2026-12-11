import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'

import { GET as cronLembretesGet } from '@/app/api/cron/lembretes/route'
import { BARBEARIA_PADRAO_ID, CONFIGURACAO_INICIAL } from '@/constants/barbearia'
import {
  gerarTokenRedefinicaoSenha,
  impressaoSenhasAtivas,
  verificarTokenRedefinicaoSenha,
} from '@/lib/redefinicao-senha'
import { gerarHashSenha, verificarSenha } from '@/lib/senha'
import { autenticarAdmin, obterConfiguracao, salvarExpediente, salvarTelefoneContato } from '@/services/admin'
import {
  buscarPorTelefone,
  cancelarAgendamento,
  concluirAgendamento,
  confirmarAgendamento,
  horariosDisponiveis,
  listarAgenda,
  type NovaReserva,
} from '@/services/agenda'
import { processarLembretesAutomaticos } from '@/services/lembretes'
import {
  atualizarBarbeariaPlataforma,
  cadastrarBarbeariaOnboarding,
  definirAtivaBarbeariaPlataforma,
  listarAdminsPlataforma,
  listarBarbeariasPlataforma,
  obterDadosEdicaoPlataforma,
  redefinirSenhaAdminPlataforma,
} from '@/services/onboarding'
import { resolverBarbeariaAtiva } from '@/services/barbearias'
import { obterRepositorio } from '@/storage'
import { listarProfissionaisAtivos, salvarProfissional } from '@/services/profissionais'
import { listarServicosAtivos, salvarServico } from '@/services/servicos'
import { definirRepositorio } from '@/storage'
import { criarRepositorioMemoria, type RepositorioMemoria } from '@/storage/memoria'
import { ErroIntegridadeTenant } from '@/storage/repositorio'
import { NextRequest } from 'next/server'

// Relógio fixo: 30/11/2026 às 08:00 (hora local).
const agora = new Date(2026, 10, 30, 8, 0, 0)
const dataAtual = '2026-11-30'
const horaAtual = '08:00'

const TENANT_JG = BARBEARIA_PADRAO_ID
const TENANT_ROMULO = 'romulo-barber'
const TENANT_SEM_NOTIF = 'barbearia-sem-notif'

function preparar(): RepositorioMemoria {
  const repo = criarRepositorioMemoria()
  repo.registrarBarbearia(
    {
      id: TENANT_ROMULO,
      slug: TENANT_ROMULO,
      nome: 'Rômulo Barber (Demo)',
      subtitulo: 'Rômulo · Barber (Demo)',
      logoUrl: null,
      ficticia: true,
      notificacoesAtivas: false,
      ativa: true,
    },
    {
      servicos: [
        { id: 'svc-romulo-corte', nome: 'Corte Masculino', duracaoMinutos: 30, preco: 40, ativo: true },
        { id: 'svc-romulo-combo', nome: 'Corte + Barba', duracaoMinutos: 60, preco: 65, ativo: true },
      ],
      profissionais: [
        { id: 'pro-romulo', nome: 'Rômulo', ativo: true },
        { id: 'pro-andre', nome: 'André', ativo: true },
      ],
      telefoneContato: '+55 11 90000-0001',
    },
  )
  repo.registrarBarbearia(
    {
      id: TENANT_SEM_NOTIF,
      slug: TENANT_SEM_NOTIF,
      nome: 'Barbearia Real Sem Notificação',
      subtitulo: 'Sem Notificação',
      logoUrl: null,
      ficticia: false,
      notificacoesAtivas: false,
      ativa: true,
    },
    {
      servicos: [{ id: 'svc-sn-corte', nome: 'Corte', duracaoMinutos: 30, preco: 40, ativo: true }],
      profissionais: [{ id: 'pro-sn-1', nome: 'Lucas', ativo: true }],
    },
  )
  definirRepositorio(repo)
  return repo
}

function reservar(
  parcial: Partial<NovaReserva> = {},
  barbeariaId: string = TENANT_JG,
) {
  return confirmarAgendamento(
    barbeariaId,
    {
      servicoId: barbeariaId === TENANT_JG ? 'svc-corte-masculino' : 'svc-romulo-corte',
      profissionalId: barbeariaId === TENANT_JG ? 'pro-joao' : 'pro-romulo',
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

async function validarRegrasBase() {
  preparar()
  const livre = await reservar()
  assert.equal(livre.ok, true)
  if (livre.ok) {
    assert.equal(livre.valor.status, 'Agendado')
    assert.equal(livre.valor.telefone, '24998179981')
    assert.equal(livre.valor.barbeariaId, TENANT_JG)
    assert.equal(livre.valor.duracaoMinutos, 30)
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
  const sessenta = await horariosDisponiveis(
    TENANT_JG,
    'svc-corte-barba',
    'pro-joao',
    '2026-12-02',
    agora,
  )
  assert.equal(sessenta.includes('18:00'), true)
  assert.equal(sessenta.includes('18:30'), false)
  assert.equal(sessenta[0], '09:00')

  preparar()
  await reservar({ servicoId: 'svc-corte-barba', horario: '09:00' })
  const depoisDoCorte = await horariosDisponiveis(
    TENANT_JG,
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
    const cancelado = await cancelarAgendamento(
      TENANT_JG,
      criado.valor.id,
      '24998179981',
      dataAtual,
      horaAtual,
    )
    assert.equal(cancelado.ok, true)
  }
  const liberado = await horariosDisponiveis(
    TENANT_JG,
    'svc-corte-masculino',
    'pro-joao',
    '2026-12-02',
    agora,
  )
  assert.equal(liberado.includes('09:00'), true)

  preparar()
  const passado = await confirmarAgendamento(
    TENANT_JG,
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
  await salvarServico(TENANT_JG, {
    id: 'svc-barba',
    nome: 'Barba',
    duracaoMinutos: 30,
    preco: 30,
    ativo: false,
  })
  await salvarProfissional(TENANT_JG, { id: 'pro-pedro', nome: 'Pedro', ativo: false })
  assert.equal((await listarServicosAtivos(TENANT_JG)).some((item) => item.id === 'svc-barba'), false)
  assert.equal(
    (await listarProfissionaisAtivos(TENANT_JG)).some((item) => item.id === 'pro-pedro'),
    false,
  )

  preparar()
  const domingo = await horariosDisponiveis(
    TENANT_JG,
    'svc-corte-masculino',
    'pro-joao',
    '2026-12-06',
    agora,
  )
  assert.deepEqual(domingo, [])
}

async function validarIsolamentoMultiempresa() {
  const repo = preparar()

  // 1. Serviços, profissionais, configuração e expediente isolados entre tenants
  await salvarServico(TENANT_ROMULO, {
    nome: 'Degradê Exclusivo Rômulo',
    duracaoMinutos: 45,
    preco: 55,
    ativo: true,
  })
  await salvarProfissional(TENANT_ROMULO, { nome: 'Felipe', ativo: true })
  await salvarTelefoneContato(TENANT_ROMULO, '+55 11 98888-7777')

  const expRomulo = structuredClone(CONFIGURACAO_INICIAL.expediente)
  expRomulo.segunda = { aberto: false, inicio: null, fim: null }
  await salvarExpediente(TENANT_ROMULO, expRomulo)

  const servicosJg = await listarServicosAtivos(TENANT_JG)
  const servicosRomulo = await listarServicosAtivos(TENANT_ROMULO)
  assert.equal(servicosJg.some((s) => s.nome === 'Degradê Exclusivo Rômulo'), false)
  assert.equal(servicosRomulo.some((s) => s.nome === 'Degradê Exclusivo Rômulo'), true)

  const profsJg = await listarProfissionaisAtivos(TENANT_JG)
  const profsRomulo = await listarProfissionaisAtivos(TENANT_ROMULO)
  assert.equal(profsJg.some((p) => p.nome === 'Felipe'), false)
  assert.equal(profsRomulo.some((p) => p.nome === 'Felipe'), true)

  const cfgJg = await obterConfiguracao(TENANT_JG)
  const cfgRomulo = await obterConfiguracao(TENANT_ROMULO)
  assert.equal(cfgJg.telefoneContato, CONFIGURACAO_INICIAL.telefoneContato)
  assert.equal(cfgRomulo.telefoneContato, '+55 11 98888-7777')
  assert.equal(cfgJg.expediente.segunda.aberto, true)
  assert.equal(cfgRomulo.expediente.segunda.aberto, false)

  // 2. Agendamentos isolados (mesmo telefone e mesmo horário em tenants distintos)
  const agJg = await reservar({ telefone: '24998179981', horario: '09:00' }, TENANT_JG)
  const agRomulo = await reservar({ telefone: '24998179981', horario: '09:00' }, TENANT_ROMULO)
  assert.equal(agJg.ok, true)
  assert.equal(agRomulo.ok, true)

  const agendaJg = await listarAgenda(TENANT_JG)
  const agendaRomulo = await listarAgenda(TENANT_ROMULO)
  assert.equal(agendaJg.length, 1)
  assert.equal(agendaRomulo.length, 1)
  assert.equal(agendaJg[0].barbeariaId, TENANT_JG)
  assert.equal(agendaRomulo[0].barbeariaId, TENANT_ROMULO)

  const buscaJg = await buscarPorTelefone(TENANT_JG, '(24) 99817-9981')
  const buscaRomulo = await buscarPorTelefone(TENANT_ROMULO, '(24) 99817-9981')
  assert.equal(buscaJg.length, 1)
  assert.equal(buscaRomulo.length, 1)
  assert.notEqual(buscaJg[0].id, buscaRomulo[0].id)

  // 3. Rejeição de serviço ou profissional de outro tenant (regra de aplicação e integridade no repositório)
  const servicoCruzado = await reservar(
    { servicoId: 'svc-romulo-corte', profissionalId: 'pro-joao', horario: '10:00' },
    TENANT_JG,
  )
  assert.equal(servicoCruzado.ok, false)

  const profCruzado = await reservar(
    { servicoId: 'svc-corte-masculino', profissionalId: 'pro-romulo', horario: '10:00' },
    TENANT_JG,
  )
  assert.equal(profCruzado.ok, false)

  await assert.rejects(
    () =>
      repo.inserirAgendamento(TENANT_JG, {
        id: 'ag-cruzado',
        barbeariaId: TENANT_JG,
        clienteNome: 'Teste Cruzado',
        telefone: '24998179981',
        servicoId: 'svc-romulo-corte',
        profissionalId: 'pro-joao',
        data: '2026-12-03',
        horario: '11:00',
        duracaoMinutos: 30,
        observacoes: '',
        status: 'Agendado',
        criadoEm: '',
      }),
    ErroIntegridadeTenant,
  )

  // 4. Concluir agendamento de outro tenant deve falhar
  if (agRomulo.ok) {
    const concluirCruzado = await concluirAgendamento(TENANT_JG, agRomulo.valor.id)
    assert.equal(concluirCruzado.ok, false)
  }
}

async function validarDuracaoHistorica() {
  preparar()

  // Cria reserva de 60 minutos (Corte + Barba) às 09:00
  const criado = await reservar({ servicoId: 'svc-corte-barba', horario: '09:00' }, TENANT_JG)
  assert.equal(criado.ok, true)
  if (!criado.ok) return
  assert.equal(criado.valor.duracaoMinutos, 60)

  // Altera o serviço no catálogo para 30 minutos
  const editado = await salvarServico(TENANT_JG, {
    id: 'svc-corte-barba',
    nome: 'Corte + Barba',
    duracaoMinutos: 30,
    preco: 70,
    ativo: true,
  })
  assert.equal(editado.ok, true)

  // A listagem ainda mostra a duração histórica de 60 minutos
  const agenda = await listarAgenda(TENANT_JG)
  assert.equal(agenda[0].duracaoMinutos, 60)

  // A disponibilidade continua bloqueando 09:00 e 09:30 (60 min originais), liberando só 10:00
  const livres = await horariosDisponiveis(
    TENANT_JG,
    'svc-corte-masculino',
    'pro-joao',
    '2026-12-02',
    agora,
  )
  assert.equal(livres.includes('09:00'), false)
  assert.equal(livres.includes('09:30'), false)
  assert.equal(livres.includes('10:00'), true)
}

async function validarAutorizacaoPublica() {
  preparar()
  const agJg = await reservar({ telefone: '24998179981', horario: '09:00' }, TENANT_JG)
  assert.equal(agJg.ok, true)
  if (!agJg.ok) return

  // Telefone divergente no mesmo tenant -> bloqueado
  const telErrado = await cancelarAgendamento(
    TENANT_JG,
    agJg.valor.id,
    '24999990000',
    dataAtual,
    horaAtual,
  )
  assert.equal(telErrado.ok, false)

  // Telefone igual, mas em tenant diferente -> bloqueado
  const tenantErrado = await cancelarAgendamento(
    TENANT_ROMULO,
    agJg.valor.id,
    '24998179981',
    dataAtual,
    horaAtual,
  )
  assert.equal(tenantErrado.ok, false)

  // Telefone inválido/ausente -> bloqueado
  const semTel = await cancelarAgendamento(TENANT_JG, agJg.valor.id, '', dataAtual, horaAtual)
  assert.equal(semTel.ok, false)

  // Titular legítimo no tenant correto -> permitido
  const legitimo = await cancelarAgendamento(
    TENANT_JG,
    agJg.valor.id,
    '24998179981',
    dataAtual,
    horaAtual,
  )
  assert.equal(legitimo.ok, true)
  if (legitimo.ok) assert.equal(legitimo.valor.status, 'Cancelado')
}

async function validarAutenticacaoAdmin() {
  const repo = preparar()
  const hashJg = gerarHashSenha('SenhaForteJG!2026')
  const hashInativo = gerarHashSenha('SenhaInativo!2026')

  // Hash usa scrypt com salt único (nunca texto simples)
  assert.equal(hashJg.startsWith('scrypt$'), true)
  assert.notEqual(hashJg, gerarHashSenha('SenhaForteJG!2026'))
  assert.equal(verificarSenha('SenhaForteJG!2026', hashJg), true)
  assert.equal(verificarSenha('senha-errada', hashJg), false)

  repo.registrarUsuarioAdmin({
    id: 'usr-jg-1',
    barbeariaId: TENANT_JG,
    email: 'dono@joaoguilherme.test',
    nome: 'João Guilherme',
    senhaHash: hashJg,
    papel: 'dono',
    ativo: true,
  })
  repo.registrarUsuarioAdmin({
    id: 'usr-jg-inativo',
    barbeariaId: TENANT_JG,
    email: 'inativo@joaoguilherme.test',
    nome: 'Ex-gerente',
    senhaHash: hashInativo,
    papel: 'gerente',
    ativo: false,
  })

  // Login válido no tenant correto
  const ok = await autenticarAdmin(TENANT_JG, 'DONO@joaoguilherme.test', 'SenhaForteJG!2026')
  assert.equal(ok.ok, true)
  if (ok.ok) assert.equal(ok.valor.barbeariaId, TENANT_JG)

  // Senha errada -> falha
  const senhaErrada = await autenticarAdmin(TENANT_JG, 'dono@joaoguilherme.test', 'errada')
  assert.equal(senhaErrada.ok, false)

  // Usuário da João Guilherme tentando autenticar em outro tenant -> falha
  const tenantCruzado = await autenticarAdmin(
    TENANT_ROMULO,
    'dono@joaoguilherme.test',
    'SenhaForteJG!2026',
  )
  assert.equal(tenantCruzado.ok, false)

  // Usuário inativo -> falha
  const inativo = await autenticarAdmin(TENANT_JG, 'inativo@joaoguilherme.test', 'SenhaInativo!2026')
  assert.equal(inativo.ok, false)

  // Confirma que a assinatura HMAC de sessão é específica por barbearia
  const segredoTeste = 'segredo-teste-com-mais-de-32-caracteres-123456'
  const expira = String(Math.floor(Date.now() / 1000) + 3600)
  const payloadJg = `admin.${TENANT_JG}.usr-jg-1.${expira}`
  const payloadRomulo = `admin.${TENANT_ROMULO}.usr-jg-1.${expira}`
  const sigJg = createHmac('sha256', segredoTeste).update(payloadJg).digest('hex')
  const sigRomulo = createHmac('sha256', segredoTeste).update(payloadRomulo).digest('hex')
  assert.notEqual(sigJg, sigRomulo)
}

async function validarCronLembretesWhatsapp() {
  preparar()

  // Salva e isola env vars durante este teste
  const envAnterior = {
    CRON_SECRET: process.env.CRON_SECRET,
    WHATSAPP_WEBHOOK_URL: process.env.WHATSAPP_WEBHOOK_URL,
    WHATSAPP_WEBHOOK_TOKEN: process.env.WHATSAPP_WEBHOOK_TOKEN,
    WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID,
    WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN,
  }
  const fetchOriginal = globalThis.fetch

  try {
    // 1. Sem CRON_SECRET -> bloqueia (500)
    delete process.env.CRON_SECRET
    const resSemSegredo = await cronLembretesGet(new NextRequest('http://localhost/api/cron/lembretes'))
    assert.equal(resSemSegredo.status, 500)

    // 2. Com CRON_SECRET, mas token ausente/inválido -> bloqueia (401)
    process.env.CRON_SECRET = 'segredo-cron-teste-12345'
    const resSemHeader = await cronLembretesGet(new NextRequest('http://localhost/api/cron/lembretes'))
    assert.equal(resSemHeader.status, 401)

    const resTokenErrado = await cronLembretesGet(
      new NextRequest('http://localhost/api/cron/lembretes', {
        headers: { authorization: 'Bearer token-invalido' },
      }),
    )
    assert.equal(resTokenErrado.status, 401)

    // 3. Agenda em 3 tenants dentro da janela de 24h (agora = 2026-11-30 08:00, reserva = 2026-11-30 14:00)
    const agJg = await confirmarAgendamento(
      TENANT_JG,
      {
        servicoId: 'svc-corte-masculino',
        profissionalId: 'pro-joao',
        data: '2026-11-30',
        horario: '14:00',
        clienteNome: 'Cliente Real',
        telefone: '24998179981',
      },
      dataAtual,
      horaAtual,
    )
    assert.equal(agJg.ok, true)

    const agFicticia = await confirmarAgendamento(
      TENANT_ROMULO,
      {
        servicoId: 'svc-romulo-corte',
        profissionalId: 'pro-romulo',
        data: '2026-11-30',
        horario: '14:00',
        clienteNome: 'Cliente Demo',
        telefone: '11900000001',
      },
      dataAtual,
      horaAtual,
    )
    assert.equal(agFicticia.ok, true)

    const agSemNotif = await confirmarAgendamento(
      TENANT_SEM_NOTIF,
      {
        servicoId: 'svc-sn-corte',
        profissionalId: 'pro-sn-1',
        data: '2026-11-30',
        horario: '14:00',
        clienteNome: 'Cliente Sem Notif',
        telefone: '11900000002',
      },
      dataAtual,
      horaAtual,
    )
    assert.equal(agSemNotif.ok, true)

    // Mock de WhatsApp 100% em memória (nenhuma requisição de rede real)
    delete process.env.WHATSAPP_PHONE_NUMBER_ID
    delete process.env.WHATSAPP_ACCESS_TOKEN
    process.env.WHATSAPP_WEBHOOK_URL = 'https://mock.local/webhook'
    process.env.WHATSAPP_WEBHOOK_TOKEN = 'token-mock'

    const chamadasMock: Array<{ telefone: string; mensagem: string }> = []
    globalThis.fetch = (async (_url, init) => {
      const corpo = JSON.parse(String(init?.body ?? '{}')) as {
        telefone?: string
        mensagem?: string
      }
      chamadasMock.push({ telefone: corpo.telefone ?? '', mensagem: corpo.mensagem ?? '' })
      // Pequeno atraso assíncrono para exercitar concorrência real entre duas chamadas simultâneas
      await new Promise((resolve) => setTimeout(resolve, 25))
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }) as typeof fetch

    // 4. Duas execuções concorrentes: apenas 1 envio total, somente para joao-guilherme
    const [r1, r2] = await Promise.all([
      processarLembretesAutomaticos(agora),
      processarLembretesAutomaticos(agora),
    ])

    assert.equal(r1.enviados + r2.enviados, 1)
    assert.equal(r1.falhas + r2.falhas, 0)
    assert.equal(chamadasMock.length, 1)
    assert.equal(chamadasMock[0].telefone, '5524998179981')
    assert.equal(chamadasMock[0].mensagem.includes('João Guilherme Barbearia'), true)

    // 5. Terceira chamada após envio confirmado não dispara duplicata
    const r3 = await processarLembretesAutomaticos(agora)
    assert.equal(r3.enviados, 0)
    assert.equal(chamadasMock.length, 1)
  } finally {
    globalThis.fetch = fetchOriginal
    for (const [k, v] of Object.entries(envAnterior)) {
      if (v === undefined) delete process.env[k]
      else process.env[k] = v
    }
  }
}

async function validarOnboardingPlataforma() {
  preparar()

  const expedientePiloto = structuredClone(CONFIGURACAO_INICIAL.expediente)
  expedientePiloto.segunda = { aberto: false, inicio: null, fim: null }

  // 1. Slugs reservados são bloqueados
  const reservado = await cadastrarBarbeariaOnboarding({
    slug: 'joao-guilherme',
    nome: 'Tentativa Duplicada',
    subtitulo: 'Tentativa',
    telefoneContato: '+55 24 99999-1111',
    endereco: 'Rua Teste, 100',
    expediente: expedientePiloto,
    servicos: [{ nome: 'Corte', duracaoMinutos: 30, preco: 40 }],
    profissionais: [{ nome: 'Marcos' }],
    admin: { nome: 'Marcos', email: 'marcos@piloto.test', senha: 'SenhaForte!2026' },
  })
  assert.equal(reservado.ok, false)

  // 2. Cadastro de barbearia piloto real
  const criada = await cadastrarBarbeariaOnboarding({
    slug: 'barbearia-piloto',
    nome: 'Barbearia Piloto',
    subtitulo: 'Barbearia · Piloto',
    telefoneContato: '+55 24 98888-1234',
    endereco: 'Av. Principal, 500, Centro',
    expediente: expedientePiloto,
    servicos: [
      { nome: 'Corte Social', duracaoMinutos: 30, preco: 45 },
      { nome: 'Barba Completa', duracaoMinutos: 30, preco: 30 },
    ],
    profissionais: [{ nome: 'Rafael' }],
    admin: { nome: 'Rafael Dono', email: 'rafael@piloto.test', senha: 'SenhaPiloto!2026' },
  })
  assert.equal(criada.ok, true)
  if (!criada.ok) return

  assert.equal(criada.valor.slug, 'barbearia-piloto')
  assert.equal(criada.valor.ficticia, false)
  assert.equal(criada.valor.notificacoesAtivas, false)
  assert.equal(criada.valor.ativa, true)

  // 3. Slug duplicado é recusado
  const duplicado = await cadastrarBarbeariaOnboarding({
    slug: 'barbearia-piloto',
    nome: 'Outra Barbearia',
    subtitulo: 'Outra',
    telefoneContato: '+55 24 98888-9999',
    endereco: 'Rua B, 20',
    expediente: expedientePiloto,
    servicos: [{ nome: 'Corte', duracaoMinutos: 30, preco: 40 }],
    profissionais: [{ nome: 'Lucas' }],
    admin: { nome: 'Lucas', email: 'lucas@outra.test', senha: 'SenhaOutra!2026' },
  })
  assert.equal(duplicado.ok, false)

  // 4. Não herda catálogo de demonstração nem da João Guilherme
  const servicosPiloto = await listarServicosAtivos('barbearia-piloto')
  const profsPiloto = await listarProfissionaisAtivos('barbearia-piloto')
  const cfgPiloto = await obterConfiguracao('barbearia-piloto')
  assert.equal(servicosPiloto.length, 2)
  assert.equal(profsPiloto.length, 1)
  assert.equal(cfgPiloto.telefoneContato, '+55 24 98888-1234')
  assert.equal(cfgPiloto.endereco, 'Av. Principal, 500, Centro')
  assert.equal(cfgPiloto.expediente.segunda.aberto, false)

  // 5. Primeiro administrador autentica com hash scrypt apenas na própria barbearia
  const loginOk = await autenticarAdmin('barbearia-piloto', 'rafael@piloto.test', 'SenhaPiloto!2026')
  assert.equal(loginOk.ok, true)
  const loginCruzado = await autenticarAdmin(TENANT_JG, 'rafael@piloto.test', 'SenhaPiloto!2026')
  assert.equal(loginCruzado.ok, false)

  // 6. Listagem da plataforma mantém João Guilherme, Rômulo demo e a nova piloto
  const todas = await listarBarbeariasPlataforma()
  assert.equal(todas.some((b) => b.id === TENANT_JG && !b.ficticia), true)
  assert.equal(todas.some((b) => b.id === TENANT_ROMULO && b.ficticia && !b.notificacoesAtivas), true)
  assert.equal(
    todas.some((b) => b.id === 'barbearia-piloto' && !b.ficticia && !b.notificacoesAtivas),
    true,
  )
}

async function validarGestaoPlataforma() {
  preparar()

  const expedienteGestao = structuredClone(CONFIGURACAO_INICIAL.expediente)
  const criada = await cadastrarBarbeariaOnboarding({
    slug: 'barbearia-gestao',
    nome: 'Barbearia Gestão',
    subtitulo: 'Barbearia · Gestão',
    telefoneContato: '+55 24 97777-0001',
    endereco: 'Rua Gestão, 1',
    expediente: expedienteGestao,
    servicos: [{ nome: 'Corte', duracaoMinutos: 30, preco: 40 }],
    profissionais: [{ nome: 'Caio' }],
    admin: { nome: 'Caio Dono', email: 'caio@gestao.test', senha: 'SenhaAntiga!2026' },
  })
  assert.equal(criada.ok, true)

  // 1. Admins listados da barbearia correta, sem expor hash
  const admins = await listarAdminsPlataforma('barbearia-gestao')
  assert.equal(admins.ok, true)
  if (admins.ok) {
    assert.equal(admins.valor.length, 1)
    assert.equal(admins.valor[0].email, 'caio@gestao.test')
    assert.equal('senhaHash' in admins.valor[0], false)
  }

  // 2. Edição de dados preserva slug e notificações
  const editada = await atualizarBarbeariaPlataforma('barbearia-gestao', {
    nome: 'Barbearia Gestão Nova',
    subtitulo: 'Gestão · Nova',
    logoUrl: null,
    telefoneContato: '+55 24 97777-2222',
    endereco: 'Rua Nova, 22',
  })
  assert.equal(editada.ok, true)
  const dadosEdit = await obterDadosEdicaoPlataforma('barbearia-gestao')
  assert.equal(dadosEdit.ok, true)
  if (dadosEdit.ok) {
    assert.equal(dadosEdit.valor.nome, 'Barbearia Gestão Nova')
    assert.equal(dadosEdit.valor.telefoneContato, '+55 24 97777-2222')
    assert.equal(dadosEdit.valor.endereco, 'Rua Nova, 22')
  }
  const depoisEdicao = await obterRepositorio().obterBarbeariaPorSlug('barbearia-gestao')
  assert.equal(depoisEdicao?.slug, 'barbearia-gestao')
  assert.equal(depoisEdicao?.notificacoesAtivas, false)

  // 3. Edição com logotipo inválido é recusada
  const logoRuim = await atualizarBarbeariaPlataforma('barbearia-gestao', {
    nome: 'X',
    subtitulo: 'X',
    logoUrl: 'javascript:alert(1)',
    telefoneContato: '+55 24 97777-2222',
    endereco: 'Rua Nova, 22',
  })
  assert.equal(logoRuim.ok, false)

  // 4. João Guilherme (rota /) não pode ser desativada
  const desativarJg = await definirAtivaBarbeariaPlataforma(TENANT_JG, false)
  assert.equal(desativarJg.ok, false)
  assert.equal((await resolverBarbeariaAtiva(TENANT_JG))?.id, TENANT_JG)

  // 5. Desativar uma barbearia corta as rotas dela; reativar restaura
  const desativar = await definirAtivaBarbeariaPlataforma('barbearia-gestao', false)
  assert.equal(desativar.ok, true)
  assert.equal(await resolverBarbeariaAtiva('barbearia-gestao'), null)
  const reativar = await definirAtivaBarbeariaPlataforma('barbearia-gestao', true)
  assert.equal(reativar.ok, true)
  assert.equal((await resolverBarbeariaAtiva('barbearia-gestao'))?.id, 'barbearia-gestao')

  // 6. Redefinição de senha: senha curta recusada, antiga deixa de valer, nova funciona
  const curta = await redefinirSenhaAdminPlataforma('barbearia-gestao', admins.ok ? admins.valor[0].id : '', '123')
  assert.equal(curta.ok, false)

  const adminId = admins.ok ? admins.valor[0].id : ''
  const trocada = await redefinirSenhaAdminPlataforma('barbearia-gestao', adminId, 'NovaSenha!2026')
  assert.equal(trocada.ok, true)
  assert.equal((await autenticarAdmin('barbearia-gestao', 'caio@gestao.test', 'SenhaAntiga!2026')).ok, false)
  assert.equal((await autenticarAdmin('barbearia-gestao', 'caio@gestao.test', 'NovaSenha!2026')).ok, true)

  // 7. Admin de outra barbearia não pode ser alterado por esta barbearia
  const cruzado = await redefinirSenhaAdminPlataforma(TENANT_JG, adminId, 'OutraSenha!2026')
  assert.equal(cruzado.ok, false)

  // 8. João Guilherme continua intacta e ativa
  assert.equal((await resolverBarbeariaAtiva(TENANT_JG))?.ativa, true)
}

async function validarRedefinicaoSenhaPorLink() {
  preparar()
  process.env.ADMIN_SESSION_SECRET = 'x'.repeat(32)
  const hash = gerarHashSenha('SenhaAntiga!2026')
  const repo = obterRepositorio()
  await repo.criarUsuarioAdmin(TENANT_JG, {
    id: 'usr-reset-1',
    barbeariaId: TENANT_JG,
    email: 'reset@barbergold.test',
    nome: 'Reset',
    senhaHash: hash,
    papel: 'dono',
    ativo: true,
  })

  const contas = await repo.listarUsuariosAdminPorEmail('reset@barbergold.test')
  const token = gerarTokenRedefinicaoSenha('reset@barbergold.test', impressaoSenhasAtivas(contas))
  const payload = verificarTokenRedefinicaoSenha(token)
  assert.equal(payload?.email, 'reset@barbergold.test')
  assert.equal(verificarTokenRedefinicaoSenha(`${token}x`), null)

  const novaHash = gerarHashSenha('NovaSenha!2026')
  await repo.atualizarSenhaUsuarioAdmin(TENANT_JG, 'usr-reset-1', novaHash)
  const depois = await repo.listarUsuariosAdminPorEmail('reset@barbergold.test')
  assert.notEqual(impressaoSenhasAtivas(depois), payload?.impressao)
  assert.equal(verificarSenha('NovaSenha!2026', depois[0]?.senhaHash ?? ''), true)
  assert.equal((await autenticarAdmin(TENANT_JG, 'reset@barbergold.test', 'SenhaAntiga!2026')).ok, false)
  assert.equal((await autenticarAdmin(TENANT_JG, 'reset@barbergold.test', 'NovaSenha!2026')).ok, true)
}

async function principal() {
  await validarRegrasBase()
  await validarIsolamentoMultiempresa()
  await validarDuracaoHistorica()
  await validarAutorizacaoPublica()
  await validarAutenticacaoAdmin()
  await validarCronLembretesWhatsapp()
  await validarOnboardingPlataforma()
  await validarGestaoPlataforma()
  await validarRedefinicaoSenhaPorLink()
  console.log('todas as validacoes em memoria passaram')
}

principal().catch((erro) => {
  console.error(erro)
  process.exit(1)
})
