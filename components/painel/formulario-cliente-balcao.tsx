'use client'

import { AtSign, CircleHelp, Info, Plus, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { chaveStorageDaBarbearia } from '@/lib/tenant'
import { cn } from '@/lib/utils'
import {
  CHAVE_CLIENTES_MANUAIS,
  CHAVE_CLIENTES_METADADOS,
  type ClienteListagem,
  type ClienteManual,
  type MetadadosCliente,
} from '@/utils/clientes'
import { migrarFotoCliente } from '@/utils/foto-cliente'
import { apenasDigitos } from '@/utils/telefone'

function lerJson<T>(chave: string, fallback: T): T {
  try {
    const bruto = window.localStorage.getItem(chave)
    if (!bruto) return fallback
    return JSON.parse(bruto) as T
  } catch {
    return fallback
  }
}

function gravarJson(chave: string, valor: unknown) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    // ignora
  }
}

function formatarCpfInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length <= 3) return digitos
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`
  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`
  }
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`
}

function formatarCnpjInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 14)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 5) return `${digitos.slice(0, 2)}.${digitos.slice(2)}`
  if (digitos.length <= 8) {
    return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5)}`
  }
  if (digitos.length <= 12) {
    return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8)}`
  }
  return `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12)}`
}

function mascaraTelefoneInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length <= 2) return digitos.length ? `(${digitos}` : ''
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

const COMO_CONHECEU = [
  '',
  'Indicação',
  'Instagram',
  'Google',
  'Facebook',
  'Passou na frente',
  'Outro',
]

const ANO_ATUAL = new Date().getFullYear()
const ANOS = Array.from({ length: 100 }, (_, i) => String(ANO_ATUAL - i))
const DIAS = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'))

function CampoLinha({
  rotulo,
  obrigatorio,
  children,
  alinhamento = 'center',
}: {
  rotulo: string
  obrigatorio?: boolean
  children: React.ReactNode
  alinhamento?: 'center' | 'start'
}) {
  return (
    <div
      className={cn(
        'grid gap-2 sm:grid-cols-[7.5rem_minmax(0,1fr)]',
        alinhamento === 'start' ? 'sm:items-start' : 'sm:items-center',
      )}
    >
      <label
        className={cn(
          'text-sm font-semibold text-foreground sm:text-right',
          alinhamento === 'start' && 'sm:pt-2',
        )}
      >
        {rotulo}
        {obrigatorio ? <span className="text-destructive"> *</span> : null}
      </label>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function FormularioClienteBalcao({
  aberto,
  onFechar,
  onSalvo,
  barbeariaId,
  nomeInicial = '',
  clienteEdicao = null,
}: {
  aberto: boolean
  onFechar: () => void
  onSalvo: (cliente: ClienteListagem, contexto?: { telefoneAnterior: string }) => void | Promise<void>
  barbeariaId: string
  nomeInicial?: string
  clienteEdicao?: ClienteListagem | null
}) {
  const editando = Boolean(clienteEdicao)
  const [nome, setNome] = useState('')
  const [tipoTelefone, setTipoTelefone] = useState('Celular')
  const [telefone, setTelefone] = useState('')
  const [genero, setGenero] = useState<MetadadosCliente['genero']>('nao-informado')
  const [cpf, setCpf] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [email, setEmail] = useState('')
  const [diaNasc, setDiaNasc] = useState('')
  const [mesNasc, setMesNasc] = useState('')
  const [anoNasc, setAnoNasc] = useState('')
  const [etiquetaNova, setEtiquetaNova] = useState('')
  const [etiquetas, setEtiquetas] = useState<string[]>([])
  const [instagram, setInstagram] = useState('')
  const [comoConheceu, setComoConheceu] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [recebeEmailAgendamento, setRecebeEmailAgendamento] = useState(true)
  const [recebeSmsMarketing, setRecebeSmsMarketing] = useState(false)
  const [recebeEmailMarketing, setRecebeEmailMarketing] = useState(false)
  const [recebeWhatsappNovidades, setRecebeWhatsappNovidades] = useState(false)
  const [mostrarEndereco, setMostrarEndereco] = useState(false)
  const [endereco, setEndereco] = useState('')
  const [aviso, setAviso] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!aberto) return

    const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbeariaId)
    const metaAtual = lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {})
    const telefoneBase = clienteEdicao ? apenasDigitos(clienteEdicao.telefone) : ''
    const meta = telefoneBase ? (metaAtual[telefoneBase] ?? {}) : {}

    const nasc =
      clienteEdicao?.dataNascimento || meta.dataNascimento
        ? String(clienteEdicao?.dataNascimento || meta.dataNascimento)
        : ''
    const [ano, mes, dia] = nasc ? nasc.split('-') : ['', '', '']

    const obsBruta = meta.observacoes ?? ''
    const linhasObs = obsBruta.split('\n')
    const linhaEndereco = linhasObs.find((linha) => linha.startsWith('Endereço:'))
    const obsSemEndereco = linhasObs
      .filter((linha) => !linha.startsWith('Endereço:'))
      .join('\n')
      .trim()

    setNome((clienteEdicao?.nome || nomeInicial).trim())
    setTipoTelefone(meta.tipoTelefone || 'Celular')
    setTelefone(telefoneBase ? mascaraTelefoneInput(telefoneBase) : '')
    setGenero(meta.genero ?? 'nao-informado')
    setCpf(meta.cpf ? formatarCpfInput(meta.cpf) : '')
    setCnpj(meta.cnpj ? formatarCnpjInput(meta.cnpj) : '')
    setEmail(clienteEdicao?.email || meta.email || '')
    setDiaNasc(dia || '')
    setMesNasc(mes || '')
    setAnoNasc(ano || '')
    setEtiquetaNova('')
    setEtiquetas(clienteEdicao?.etiquetas?.length ? [...clienteEdicao.etiquetas] : meta.etiquetas ?? [])
    setInstagram(meta.instagram ? `@${meta.instagram.replace(/^@/, '')}` : '')
    setComoConheceu(meta.comoConheceu || '')
    setObservacoes(obsSemEndereco)
    setRecebeEmailAgendamento(meta.recebeEmailAgendamento ?? true)
    setRecebeSmsMarketing(meta.recebeSmsMarketing ?? false)
    setRecebeEmailMarketing(meta.recebeEmailMarketing ?? false)
    setRecebeWhatsappNovidades(meta.recebeWhatsappNovidades ?? false)
    setMostrarEndereco(Boolean(linhaEndereco))
    setEndereco(linhaEndereco ? linhaEndereco.replace(/^Endereço:\s*/, '') : '')
    setAviso('')
    setSalvando(false)
  }, [aberto, nomeInicial, clienteEdicao, barbeariaId])

  function adicionarEtiqueta() {
    const nomeTag = etiquetaNova.trim()
    if (!nomeTag) return
    if (etiquetas.some((item) => item.toLowerCase() === nomeTag.toLowerCase())) {
      setEtiquetaNova('')
      return
    }
    setEtiquetas((atual) => [...atual, nomeTag])
    setEtiquetaNova('')
  }

  async function salvar() {
    setAviso('')
    const nomeLimpo = nome.trim()
    const digitos = apenasDigitos(telefone)
    const telefoneAnterior = clienteEdicao ? apenasDigitos(clienteEdicao.telefone) : ''
    if (!nomeLimpo) {
      setAviso('Informe o nome do cliente.')
      return
    }
    if (digitos.length < 10) {
      setAviso('Informe o telefone com DDD.')
      return
    }

    const dataNascimento =
      diaNasc && mesNasc && anoNasc ? `${anoNasc}-${mesNasc}-${diaNasc}` : undefined

    const chaveManuais = chaveStorageDaBarbearia(CHAVE_CLIENTES_MANUAIS, barbeariaId)
    const chaveMetadados = chaveStorageDaBarbearia(CHAVE_CLIENTES_METADADOS, barbeariaId)
    const atuais = lerJson<ClienteManual[]>(chaveManuais, [])
    const metaAtual = lerJson<Record<string, MetadadosCliente>>(chaveMetadados, {})
    const metaAnterior = telefoneAnterior ? (metaAtual[telefoneAnterior] ?? {}) : {}

    const telefoneMudou = Boolean(telefoneAnterior && telefoneAnterior !== digitos)
    if (telefoneMudou) {
      migrarFotoCliente(telefoneAnterior, digitos)
    }

    const manuaisSemAntigo = atuais.filter((item) => {
      const digitosItem = apenasDigitos(item.telefone)
      if (telefoneAnterior && digitosItem === telefoneAnterior) return false
      if (digitosItem === digitos) return false
      return true
    })

    const manualAnterior = telefoneAnterior
      ? atuais.find((item) => apenasDigitos(item.telefone) === telefoneAnterior)
      : undefined

    const proximoManual: ClienteManual[] = [
      ...manuaisSemAntigo,
      {
        nome: nomeLimpo,
        telefone: digitos,
        email: email.trim() || undefined,
        origem: clienteEdicao?.origem ?? manualAnterior?.origem ?? 'Cadastro',
        criadoEm: manualAnterior?.criadoEm ?? new Date().toISOString(),
        etiquetas,
        dataNascimento,
        ativo: clienteEdicao?.ativo ?? true,
        bloqueado: clienteEdicao?.bloqueado ?? false,
      },
    ]

    const observacaoCompleta = [observacoes.trim(), mostrarEndereco && endereco.trim()
      ? `Endereço: ${endereco.trim()}`
      : '']
      .filter(Boolean)
      .join('\n')

    const metaBase = telefoneAnterior ? metaAnterior : (metaAtual[digitos] ?? {})
    const meta: MetadadosCliente = {
      ...metaBase,
      email: email.trim() || undefined,
      etiquetas,
      origem: clienteEdicao?.origem ?? metaBase.origem ?? 'Cadastro',
      dataNascimento,
      genero,
      cpf: apenasDigitos(cpf) || undefined,
      cnpj: apenasDigitos(cnpj) || undefined,
      instagram: instagram.trim().replace(/^@/, '') || undefined,
      comoConheceu: comoConheceu || undefined,
      observacoes: observacaoCompleta || undefined,
      tipoTelefone,
      recebeEmailAgendamento,
      recebeSmsMarketing,
      recebeEmailMarketing,
      recebeWhatsappNovidades,
      ativo: clienteEdicao?.ativo ?? true,
      bloqueado: clienteEdicao?.bloqueado,
    }

    const metaProximo = { ...metaAtual }
    if (telefoneMudou) delete metaProximo[telefoneAnterior]
    metaProximo[digitos] = meta

    gravarJson(chaveManuais, proximoManual)
    gravarJson(chaveMetadados, metaProximo)

    const hoje = new Date().toISOString().slice(0, 10)
    const clienteSalvo: ClienteListagem = {
      telefone: digitos,
      nome: nomeLimpo,
      totalAgendamentos: clienteEdicao?.totalAgendamentos ?? 0,
      totalConcluidos: clienteEdicao?.totalConcluidos ?? 0,
      ultimaData: clienteEdicao?.ultimaData ?? hoje,
      ultimoHorario: clienteEdicao?.ultimoHorario ?? '00:00',
      ultimoServico: clienteEdicao?.ultimoServico ?? 'Cadastro manual',
      ultimoServicoId: clienteEdicao?.ultimoServicoId ?? '',
      ultimoProfissionalId: clienteEdicao?.ultimoProfissionalId ?? '',
      ultimoProfissionalNome: clienteEdicao?.ultimoProfissionalNome ?? '',
      proximaDataSugerida: clienteEdicao?.proximaDataSugerida ?? hoje,
      historico: clienteEdicao?.historico ?? [],
      email: email.trim(),
      etiquetas,
      origem: clienteEdicao?.origem ?? 'Cadastro',
      bloqueado: clienteEdicao?.bloqueado ?? false,
      ativo: clienteEdicao?.ativo ?? true,
      manual: clienteEdicao?.manual ?? true,
      dataNascimento: dataNascimento ?? null,
    }

    setSalvando(true)
    try {
      await onSalvo(
        clienteSalvo,
        telefoneAnterior ? { telefoneAnterior } : undefined,
      )
      onFechar()
    } catch (erro) {
      setAviso(erro instanceof Error ? erro.message : 'Não foi possível salvar o cadastro.')
    } finally {
      setSalvando(false)
    }
  }

  if (!aberto) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-cadastrar-cliente-balcao"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-3 py-6 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onFechar()
      }}
    >
      <div className="flex max-h-[min(94vh,54rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <header className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2
            id="titulo-cadastrar-cliente-balcao"
            className="font-heading text-sm font-bold tracking-[0.06em] text-foreground uppercase sm:text-base"
          >
            {editando ? 'Atualizar cadastro do cliente' : 'Cadastrar cliente — origem balcão'}
          </h2>
          <div className="flex items-center gap-1">
            <span
              title="Ajuda"
              className="inline-flex size-8 items-center justify-center rounded-full text-primary"
            >
              <CircleHelp className="h-4 w-4" aria-hidden="true" />
            </span>
            <button
              type="button"
              aria-label="Fechar"
              onClick={onFechar}
              className="inline-flex size-8 items-center justify-center rounded-full text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <CampoLinha rotulo="Nome:" obrigatorio>
            <input
              className={classeCampo}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              autoComplete="name"
            />
          </CampoLinha>

          <CampoLinha rotulo="Telefone:" obrigatorio>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className={cn(classeCampo, 'w-auto min-w-[7.5rem]')}
                value={tipoTelefone}
                onChange={(event) => setTipoTelefone(event.target.value)}
              >
                <option>Celular</option>
                <option>Residencial</option>
                <option>Comercial</option>
              </select>
              <span className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-input bg-surface-subtle px-2.5 text-sm font-medium text-foreground">
                BR +55
              </span>
              <input
                className={cn(classeCampo, 'min-w-[10rem] flex-1')}
                value={telefone}
                onChange={(event) => setTelefone(mascaraTelefoneInput(event.target.value))}
                placeholder="(00) 00000-0000"
                inputMode="tel"
              />
              <button
                type="button"
                className="text-sm font-semibold text-primary hover:underline"
                onClick={() => setAviso('Por enquanto cadastre um telefone principal.')}
              >
                + adicionar
              </button>
            </div>
          </CampoLinha>

          <div className="border-t border-dashed border-border" />

          <CampoLinha rotulo="Gênero:">
            <select
              className={classeCampo}
              value={genero}
              onChange={(event) =>
                setGenero(event.target.value as MetadadosCliente['genero'])
              }
            >
              <option value="nao-informado">Não informado</option>
              <option value="masculino">Masculino</option>
              <option value="feminino">Feminino</option>
              <option value="outro">Outro</option>
            </select>
          </CampoLinha>

          <CampoLinha rotulo="CPF:">
            <input
              className={classeCampo}
              value={cpf}
              onChange={(event) => setCpf(formatarCpfInput(event.target.value))}
              placeholder="000.000.000-00"
              inputMode="numeric"
            />
          </CampoLinha>

          <CampoLinha rotulo="CNPJ:">
            <div className="flex items-center gap-2">
              <input
                className={classeCampo}
                value={cnpj}
                onChange={(event) => setCnpj(formatarCnpjInput(event.target.value))}
                placeholder="00.000.000/0000-00"
                inputMode="numeric"
              />
              <span
                title="Informe se o cliente for pessoa jurídica"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground"
              >
                <Info className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </CampoLinha>

          <CampoLinha rotulo="Email:">
            <input
              className={classeCampo}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="email"
            />
          </CampoLinha>

          <CampoLinha rotulo="Nascimento:">
            <div className="flex flex-wrap gap-2">
              <select
                className={cn(classeCampo, 'w-auto min-w-[5rem]')}
                value={diaNasc}
                onChange={(event) => setDiaNasc(event.target.value)}
                aria-label="Dia"
              >
                <option value="">Dia</option>
                {DIAS.map((dia) => (
                  <option key={dia} value={dia}>
                    {Number(dia)}
                  </option>
                ))}
              </select>
              <select
                className={cn(classeCampo, 'w-auto min-w-[8rem]')}
                value={mesNasc}
                onChange={(event) => setMesNasc(event.target.value)}
                aria-label="Mês"
              >
                <option value="">Mês</option>
                {MESES.map((mes, index) => (
                  <option key={mes} value={String(index + 1).padStart(2, '0')}>
                    {mes}
                  </option>
                ))}
              </select>
              <select
                className={cn(classeCampo, 'w-auto min-w-[6rem]')}
                value={anoNasc}
                onChange={(event) => setAnoNasc(event.target.value)}
                aria-label="Ano"
              >
                <option value="">Ano</option>
                {ANOS.map((ano) => (
                  <option key={ano} value={ano}>
                    {ano}
                  </option>
                ))}
              </select>
            </div>
          </CampoLinha>

          <CampoLinha rotulo="Etiquetas:" alinhamento="start">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-label="Adicionar etiqueta"
                  onClick={adicionarEtiqueta}
                  className="inline-flex size-9 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <input
                  className={cn(classeCampo, 'max-w-[14rem]')}
                  value={etiquetaNova}
                  onChange={(event) => setEtiquetaNova(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      adicionarEtiqueta()
                    }
                  }}
                  placeholder="Nova etiqueta"
                />
              </div>
              {etiquetas.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {etiquetas.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs text-foreground hover:border-destructive/40 hover:text-destructive"
                      onClick={() =>
                        setEtiquetas((atual) => atual.filter((tag) => tag !== item))
                      }
                      title="Remover etiqueta"
                    >
                      {item} ×
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </CampoLinha>

          <CampoLinha rotulo="Redes sociais:">
            <div className="relative">
              <AtSign className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className={cn(classeCampo, 'pl-9')}
                value={instagram}
                onChange={(event) => setInstagram(event.target.value)}
                placeholder="@instadocliente"
              />
            </div>
          </CampoLinha>

          <CampoLinha rotulo="Como nos conheceu:">
            <select
              className={classeCampo}
              value={comoConheceu}
              onChange={(event) => setComoConheceu(event.target.value)}
            >
              <option value="">Selecione</option>
              {COMO_CONHECEU.filter(Boolean).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </CampoLinha>

          <CampoLinha rotulo="Observações:" alinhamento="start">
            <textarea
              className="min-h-24 w-full rounded-lg border border-input bg-surface-subtle px-3 py-2 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35"
              value={observacoes}
              onChange={(event) => setObservacoes(event.target.value)}
            />
          </CampoLinha>

          <CampoLinha rotulo="Notificações:" alinhamento="start">
            <label className="flex items-start gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                className="mt-0.5 size-4 rounded border-input"
                checked={recebeEmailAgendamento}
                onChange={(event) => setRecebeEmailAgendamento(event.target.checked)}
              />
              Cliente recebe e-mails sobre seus agendamentos
            </label>
          </CampoLinha>

          <CampoLinha rotulo="Campanhas:" alinhamento="start">
            <div className="space-y-2 text-sm text-foreground">
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 rounded border-input"
                  checked={recebeSmsMarketing}
                  onChange={(event) => setRecebeSmsMarketing(event.target.checked)}
                />
                Cliente recebe SMS marketing
              </label>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 rounded border-input"
                  checked={recebeEmailMarketing}
                  onChange={(event) => setRecebeEmailMarketing(event.target.checked)}
                />
                Cliente recebe e-mail marketing
              </label>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 rounded border-input"
                  checked={recebeWhatsappNovidades}
                  onChange={(event) => setRecebeWhatsappNovidades(event.target.checked)}
                />
                Cliente recebe novidades pelo WhatsApp
              </label>
            </div>
          </CampoLinha>

          <div className="sm:pl-[7.5rem]">
            <button
              type="button"
              className="text-sm font-semibold text-primary underline-offset-2 hover:underline"
              onClick={() => setMostrarEndereco((v) => !v)}
            >
              Incluir Endereço do Cliente
            </button>
            {mostrarEndereco ? (
              <input
                className={cn(classeCampo, 'mt-2')}
                value={endereco}
                onChange={(event) => setEndereco(event.target.value)}
                placeholder="Rua, número, bairro, cidade"
              />
            ) : null}
          </div>

          {aviso ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {aviso}
            </p>
          ) : null}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3">
          <p className="text-xs text-destructive">* Campos obrigatórios</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void salvar()} disabled={salvando}>
              {salvando ? 'Salvando…' : editando ? 'Atualizar cadastro' : 'Salvar'}
            </Button>
            <Button type="button" variant="outline" onClick={onFechar} disabled={salvando}>
              Cancelar
            </Button>
          </div>
        </footer>
      </div>
    </div>
  )
}
