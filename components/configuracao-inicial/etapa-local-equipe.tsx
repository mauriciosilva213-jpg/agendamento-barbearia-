'use client'

import { ArrowLeft, ArrowRight, Loader2, Plus, Trash2, User } from 'lucide-react'
import { useId, useState } from 'react'

import { CampoWhatsApp } from '@/components/configuracao-inicial/campo-whatsapp'
import type { DadosEtapaLocalEquipe, ProfissionalInicial } from '@/models/configuracao-inicial'
import { apenasDigitos, telefoneValido } from '@/utils/telefone'

type Props = {
  nomeNegocio: string
  nomeResponsavel: string
  whatsappSugestao?: string
  valoresIniciais?: Partial<DadosEtapaLocalEquipe>
  enviando?: boolean
  onAlterarNegocio: () => void
  onVoltar: () => void
  onContinuar: (dados: DadosEtapaLocalEquipe) => Promise<void> | void
}

function formatarCelularInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 6) return `${digitos.slice(0, 2)} ${digitos.slice(2)}`
  if (digitos.length <= 10) {
    return `${digitos.slice(0, 2)} ${digitos.slice(2, 6)} ${digitos.slice(6)}`
  }
  return `${digitos.slice(0, 2)} ${digitos.slice(2, 7)} ${digitos.slice(7)}`
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0] ?? ''}${partes[1][0] ?? ''}`.toUpperCase()
}

function novoProfissional(): ProfissionalInicial {
  return {
    id: `pro-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    nome: '',
    whatsapp: '',
  }
}

export function EtapaLocalEquipeConfiguracaoInicial({
  nomeNegocio,
  nomeResponsavel,
  whatsappSugestao = '',
  valoresIniciais,
  enviando = false,
  onAlterarNegocio,
  onVoltar,
  onContinuar,
}: Props) {
  const formId = useId()
  const [whatsappClientes, setWhatsappClientes] = useState(
    formatarCelularInput(valoresIniciais?.whatsappClientes || whatsappSugestao || ''),
  )
  const [endereco, setEndereco] = useState(valoresIniciais?.endereco ?? '')
  const [donoAtende, setDonoAtende] = useState(valoresIniciais?.donoAtende ?? true)
  const [profissionais, setProfissionais] = useState<ProfissionalInicial[]>(
    valoresIniciais?.profissionais?.length ? valoresIniciais.profissionais : [],
  )

  const [erroWhatsapp, setErroWhatsapp] = useState('')
  const [erroEndereco, setErroEndereco] = useState('')
  const [errosProfissionais, setErrosProfissionais] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState('')

  function atualizarProfissional(id: string, patch: Partial<ProfissionalInicial>) {
    setProfissionais((atual) =>
      atual.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )
    if (errosProfissionais[id]) {
      setErrosProfissionais((atual) => {
        const proximo = { ...atual }
        delete proximo[id]
        return proximo
      })
    }
  }

  function removerProfissional(id: string) {
    setProfissionais((atual) => atual.filter((item) => item.id !== id))
    setErrosProfissionais((atual) => {
      const proximo = { ...atual }
      delete proximo[id]
      return proximo
    })
  }

  async function aoContinuar(event: React.FormEvent) {
    event.preventDefault()
    if (enviando) return

    const whatsappDigitos = apenasDigitos(whatsappClientes)
    const enderecoLimpo = endereco.trim()
    let ok = true

    if (whatsappDigitos && !telefoneValido(whatsappDigitos)) {
      setErroWhatsapp('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).')
      ok = false
    } else {
      setErroWhatsapp('')
    }

    if (enderecoLimpo.length > 240) {
      setErroEndereco('O endereço deve ter no máximo 240 caracteres.')
      ok = false
    } else {
      setErroEndereco('')
    }

    const novosErros: Record<string, string> = {}
    const profissionaisLimpos: ProfissionalInicial[] = []
    for (const item of profissionais) {
      const nome = item.nome.trim()
      const zap = apenasDigitos(item.whatsapp)
      if (!nome && !zap) continue
      if (nome.length < 2 || nome.length > 80) {
        novosErros[item.id] = 'Informe o nome da pessoa (entre 2 e 80 caracteres).'
        ok = false
        continue
      }
      if (zap && !telefoneValido(zap)) {
        novosErros[item.id] = 'Informe um WhatsApp válido com DDD, ou deixe em branco.'
        ok = false
        continue
      }
      profissionaisLimpos.push({
        id: item.id,
        nome,
        whatsapp: zap,
      })
    }
    setErrosProfissionais(novosErros)
    setErroGeral('')
    if (!ok) return

    try {
      await onContinuar({
        whatsappClientes: whatsappDigitos,
        endereco: enderecoLimpo,
        donoAtende,
        profissionais: profissionaisLimpos,
      })
    } catch (falha) {
      setErroGeral(
        falha instanceof Error && falha.message
          ? falha.message
          : 'Não foi possível salvar agora. Tente novamente em instantes.',
      )
    }
  }

  return (
    <form
      className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6"
      onSubmit={aoContinuar}
      noValidate
      aria-labelledby={`${formId}-titulo`}
    >
      <header className="flex flex-col gap-1.5">
        <h2
          id={`${formId}-titulo`}
          className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl"
        >
          Onde e quem atende
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          O endereço e o WhatsApp poderão aparecer para os clientes na página de agendamento.
        </p>
      </header>

      <CampoWhatsApp
        id={`${formId}-whatsapp-clientes`}
        label="WhatsApp para clientes"
        opcional
        valor={whatsappClientes}
        onChange={(valor) => {
          setWhatsappClientes(valor)
          if (erroWhatsapp) setErroWhatsapp('')
        }}
        ajuda="Número que os clientes podem usar para falar com o negócio."
        erro={erroWhatsapp}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${formId}-endereco`} className="text-sm font-medium text-foreground">
          Endereço <span className="font-normal text-muted-foreground">(opcional)</span>
        </label>
        <input
          id={`${formId}-endereco`}
          name="endereco"
          type="text"
          value={endereco}
          maxLength={240}
          autoComplete="street-address"
          aria-invalid={Boolean(erroEndereco)}
          aria-describedby={`${formId}-endereco-ajuda${erroEndereco ? ` ${formId}-endereco-erro` : ''}`}
          onChange={(event) => {
            setEndereco(event.target.value)
            if (erroEndereco) setErroEndereco('')
          }}
          placeholder="Rua, número, bairro, cidade"
          className={`h-11 w-full rounded-xl border bg-surface-subtle px-3.5 text-sm text-foreground outline-none transition placeholder:text-text-subtle focus:ring-2 ${
            erroEndereco
              ? 'border-destructive focus:border-destructive focus:ring-destructive/30'
              : 'border-input focus:border-brand-gold/60 focus:ring-ring/30'
          }`}
        />
        <p id={`${formId}-endereco-ajuda`} className="text-xs leading-relaxed text-muted-foreground">
          Você pode preencher o endereço depois, se preferir.
        </p>
        {erroEndereco ? (
          <p id={`${formId}-endereco-erro`} role="alert" className="text-xs text-destructive">
            {erroEndereco}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface-subtle px-3.5 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Estabelecimento
          </p>
          <p className="truncate text-sm font-semibold text-foreground">{nomeNegocio}</p>
        </div>
        <button
          type="button"
          onClick={onAlterarNegocio}
          className="shrink-0 text-sm font-semibold text-brand-gold underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
        >
          Alterar
        </button>
      </div>

      <section className="flex flex-col gap-3" aria-labelledby={`${formId}-equipe-titulo`}>
        <div className="flex flex-col gap-1">
          <h3
            id={`${formId}-equipe-titulo`}
            className="font-heading text-base font-bold tracking-tight text-foreground"
          >
            Quem atende os clientes?
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Cadastre quem receberá agendamentos. Você pode incluir mais pessoas depois.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="font-heading flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-brand-gold/35 bg-card text-sm font-bold text-brand-gold"
              aria-hidden="true"
            >
              {iniciais(nomeResponsavel)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {nomeResponsavel || 'Responsável pela conta'}
              </p>
              <p className="text-xs text-muted-foreground">Responsável pela conta</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-foreground">
            <span className="hidden sm:inline" id={`${formId}-dono-atende-label`}>
              Também atende
            </span>
            <span className="sm:hidden" id={`${formId}-dono-atende-label-mobile`}>
              Atende
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={donoAtende}
              aria-labelledby={`${formId}-dono-atende-label`}
              onClick={() => setDonoAtende((atual) => !atual)}
              className={`relative h-6 w-11 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 ${
                donoAtende ? 'bg-brand-gold' : 'bg-border'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-primary-foreground transition ${
                  donoAtende ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {profissionais.map((pessoa, indice) => (
            <div
              key={pessoa.id}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-subtle p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Pessoa {indice + 1}
                </p>
                <button
                  type="button"
                  onClick={() => removerProfissional(pessoa.id)}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-destructive transition hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remover
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`${formId}-pro-nome-${pessoa.id}`}
                  className="text-xs font-medium text-muted-foreground"
                >
                  Nome
                </label>
                <div className="relative">
                  <User
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
                  />
                  <input
                    id={`${formId}-pro-nome-${pessoa.id}`}
                    type="text"
                    value={pessoa.nome}
                    maxLength={80}
                    onChange={(event) =>
                      atualizarProfissional(pessoa.id, { nome: event.target.value })
                    }
                    placeholder="Ex.: Ana Paula"
                    aria-invalid={Boolean(errosProfissionais[pessoa.id])}
                    className={`h-10 w-full rounded-xl border bg-card pr-3 pl-9 text-sm text-foreground outline-none transition placeholder:text-text-subtle focus:ring-2 ${
                      errosProfissionais[pessoa.id]
                        ? 'border-destructive focus:border-destructive focus:ring-destructive/30'
                        : 'border-input focus:border-brand-gold/60 focus:ring-ring/30'
                    }`}
                  />
                </div>
              </div>

              <CampoWhatsApp
                id={`${formId}-pro-zap-${pessoa.id}`}
                label="WhatsApp"
                opcional
                valor={pessoa.whatsapp}
                onChange={(valor) => atualizarProfissional(pessoa.id, { whatsapp: valor })}
              />

              {errosProfissionais[pessoa.id] ? (
                <p role="alert" className="text-xs text-destructive">
                  {errosProfissionais[pessoa.id]}
                </p>
              ) : null}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setProfissionais((atual) => [...atual, novoProfissional()])}
          className="font-heading inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-dashed border-brand-gold/40 bg-brand-gold/5 px-4 text-sm font-semibold text-brand-gold transition hover:bg-brand-gold/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Adicionar outra pessoa
        </button>
      </section>

      {erroGeral ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {erroGeral}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onVoltar}
          disabled={enviando}
          className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface-subtle px-5 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 disabled:opacity-60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar
        </button>
        <button
          type="submit"
          disabled={enviando}
          aria-busy={enviando}
          className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Salvando…
            </>
          ) : (
            <>
              Continuar
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  )
}
