'use client'

import { CheckCircle2, Hourglass } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { entrarNaListaEspera } from '@/app/acoes'
import { useIdioma } from '@/components/provedor-idioma'
import type { PeriodoListaEspera } from '@/services/lista-espera'
import { formatarTelefone } from '@/utils/telefone'

interface Props {
  barbeariaSlug: string
  servicoId: string
  servicoNome: string
  profissionalId: string
  profissionalNome: string
  dataSugerida?: string
  nomeInicial?: string
  telefoneInicial?: string
  destaque?: boolean
}

function dataHojeIso(): string {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function ListaEsperaCliente({
  barbeariaSlug,
  servicoId,
  servicoNome,
  profissionalId,
  profissionalNome,
  dataSugerida,
  nomeInicial = '',
  telefoneInicial = '',
  destaque = false,
}: Props) {
  const { idioma } = useIdioma()
  const en = idioma === 'en'

  const [aberto, setAberto] = useState(destaque)
  const [data, setData] = useState(dataSugerida || dataHojeIso())
  const [periodo, setPeriodo] = useState<PeriodoListaEspera>('qualquer')
  const [nome, setNome] = useState(nomeInicial)
  const [telefone, setTelefone] = useState(telefoneInicial)
  const [email, setEmail] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState(false)

  async function enviar(event: FormEvent) {
    event.preventDefault()
    setErro('')
    setEnviando(true)
    const res = await entrarNaListaEspera({
      barbeariaSlug,
      servicoId,
      profissionalId,
      data,
      periodo,
      clienteNome: nome,
      telefone,
      email: email.trim() || undefined,
    })
    setEnviando(false)
    if (res.ok) {
      setSucesso(true)
    } else {
      setErro(res.mensagem)
    }
  }

  if (sucesso) {
    return (
      <div className="mt-4 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm">
        <div className="flex items-center gap-2 font-semibold text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {en ? 'You are on the waitlist!' : 'Você entrou na lista de espera!'}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {en
            ? `If a slot opens for ${servicoNome} with ${profissionalNome}, we will let you know.`
            : `Se abrir uma vaga para ${servicoNome} com ${profissionalNome}, avisaremos você.`}
        </p>
      </div>
    )
  }

  if (!aberto) {
    return (
      <div className="mt-4 border-t border-border/60 pt-4">
        <button
          type="button"
          onClick={() => setAberto(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-gold/35 bg-brand-gold/5 px-3.5 py-2.5 text-xs font-medium text-brand-gold transition hover:bg-brand-gold/10"
        >
          <Hourglass className="h-3.5 w-3.5" />
          {en
            ? "Didn't find a time? Join the waitlist"
            : 'Não encontrou horário? Entrar na lista de espera'}
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={enviar}
      className="mt-4 space-y-3 rounded-2xl border border-brand-gold/35 bg-surface-subtle/80 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Hourglass className="h-4 w-4 text-brand-gold" />
          <h3 className="text-sm font-semibold text-foreground">
            {en ? 'Join the waitlist' : 'Lista de espera'}
          </h3>
        </div>
        {!destaque ? (
          <button
            type="button"
            onClick={() => setAberto(false)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            {en ? 'Close' : 'Fechar'}
          </button>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">
        {en
          ? 'Leave your contact and we will notify you if a spot opens up.'
          : 'Deixe seu contato para avisarmos assim que abrir uma vaga.'}
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {en ? 'Preferred date' : 'Data desejada'}
          <input
            type="date"
            value={data}
            min={dataHojeIso()}
            onChange={(e) => setData(e.target.value)}
            required
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:border-brand-gold/60 focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {en ? 'Period' : 'Período'}
          <select
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value as PeriodoListaEspera)}
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs text-foreground focus:border-brand-gold/60 focus:outline-none"
          >
            <option value="qualquer">{en ? 'Any time' : 'Qualquer horário'}</option>
            <option value="manha">{en ? 'Morning' : 'Manhã'}</option>
            <option value="tarde">{en ? 'Afternoon' : 'Tarde'}</option>
            <option value="noite">{en ? 'Evening' : 'Noite'}</option>
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        {en ? 'Your name' : 'Seu nome'}
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          autoComplete="name"
          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-brand-gold/60 focus:outline-none"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        {en ? 'WhatsApp / Phone' : 'WhatsApp / Telefone'}
        <input
          value={telefone}
          onChange={(e) => setTelefone(formatarTelefone(e.target.value))}
          required
          inputMode="tel"
          placeholder="(11) 99999-9999"
          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-brand-gold/60 focus:outline-none"
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        {en ? 'Email (optional — instant alert on cancellation)' : 'E-mail (opcional — aviso automático se vagar)'}
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="voce@exemplo.com"
          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-brand-gold/60 focus:outline-none"
        />
      </label>

      {erro ? <p className="text-xs text-destructive">{erro}</p> : null}

      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-xl bg-brand-gold px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-105 disabled:opacity-60"
      >
        {enviando
          ? en
            ? 'Saving…'
            : 'Registrando…'
          : en
            ? 'Join waitlist'
            : 'Entrar na lista de espera'}
      </button>
    </form>
  )
}
