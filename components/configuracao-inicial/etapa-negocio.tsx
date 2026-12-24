'use client'

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplets,
  Eye,
  Flower2,
  Hand,
  Loader2,
  PawPrint,
  PenLine,
  Scissors,
  Sparkles,
  Stethoscope,
  Store,
  type LucideIcon,
} from 'lucide-react'
import { useId, useState } from 'react'

import {
  OBJETIVOS_INICIAIS,
  TAMANHOS_EQUIPE,
  TIPOS_NEGOCIO,
  type DadosEtapaNegocio,
  type ObjetivoInicial,
  type TamanhoEquipe,
  type TipoNegocio,
} from '@/models/configuracao-inicial'

type Props = {
  valoresIniciais?: Partial<DadosEtapaNegocio>
  nomeSugestao?: string
  enviando?: boolean
  onVoltar?: () => void
  onContinuar: (dados: DadosEtapaNegocio) => Promise<void> | void
}

const ICONE_TIPO: Record<TipoNegocio, LucideIcon> = {
  Barbearia: Scissors,
  'Salão de beleza': Sparkles,
  'Estúdio de unhas': Hand,
  'Cílios e sobrancelhas': Eye,
  Estética: Flower2,
  'Spa e massoterapia': Droplets,
  Clínica: Stethoscope,
  'Pet shop': PawPrint,
  Tatuagem: PenLine,
  Outro: Store,
}

function classeCartao(selecionada: boolean, temErro = false): string {
  if (temErro && !selecionada) {
    return 'border-destructive/50 bg-surface-subtle text-foreground hover:border-destructive/70'
  }
  if (selecionada) {
    return 'border-brand-gold bg-brand-gold/10 text-foreground'
  }
  return 'border-border bg-surface-subtle text-foreground hover:border-brand-gold/35'
}

export function EtapaNegocioConfiguracaoInicial({
  valoresIniciais,
  nomeSugestao = '',
  enviando = false,
  onVoltar,
  onContinuar,
}: Props) {
  const formId = useId()
  const [tipoNegocio, setTipoNegocio] = useState<TipoNegocio>(
    valoresIniciais?.tipoNegocio ?? 'Barbearia',
  )
  const [nomeNegocio, setNomeNegocio] = useState(
    valoresIniciais?.nomeNegocio?.trim() || nomeSugestao.trim() || '',
  )
  const [tamanhoEquipe, setTamanhoEquipe] = useState<TamanhoEquipe | ''>(
    valoresIniciais?.tamanhoEquipe ?? '',
  )
  const [objetivos, setObjetivos] = useState<ObjetivoInicial[]>(valoresIniciais?.objetivos ?? [])

  const [erroTipo, setErroTipo] = useState('')
  const [erroNome, setErroNome] = useState('')
  const [erroEquipe, setErroEquipe] = useState('')
  const [erroGeral, setErroGeral] = useState('')

  function alternarObjetivo(objetivo: ObjetivoInicial) {
    setObjetivos((atual) =>
      atual.includes(objetivo) ? atual.filter((item) => item !== objetivo) : [...atual, objetivo],
    )
  }

  async function aoContinuar(event: React.FormEvent) {
    event.preventDefault()
    if (enviando) return

    const nomeLimpo = nomeNegocio.trim()
    const novoErroTipo = tipoNegocio ? '' : 'Selecione o tipo de negócio.'
    const novoErroNome =
      nomeLimpo.length < 3 || nomeLimpo.length > 120
        ? 'Informe o nome do negócio (entre 3 e 120 caracteres).'
        : ''
    const novoErroEquipe = tamanhoEquipe ? '' : 'Selecione quantas pessoas atendem clientes.'

    setErroTipo(novoErroTipo)
    setErroNome(novoErroNome)
    setErroEquipe(novoErroEquipe)
    setErroGeral('')

    if (novoErroTipo || novoErroNome || novoErroEquipe || !tamanhoEquipe) return

    try {
      await onContinuar({
        tipoNegocio,
        nomeNegocio: nomeLimpo,
        tamanhoEquipe,
        objetivos,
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
          Vamos começar pelo seu negócio
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Três respostas rápidas e a BarberGold já se ajusta ao seu jeito de trabalhar.
        </p>
      </header>

      <fieldset className="flex flex-col gap-2.5" aria-required="true">
        <legend className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">Qual é o tipo do seu negócio?</span>
          <span className="text-xs font-normal leading-relaxed text-muted-foreground">
            Com isso a gente já sugere seus serviços e usa os termos do seu ramo.
          </span>
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Tipo de negócio">
          {TIPOS_NEGOCIO.map((tipo) => {
            const selecionado = tipoNegocio === tipo
            const Icone = ICONE_TIPO[tipo]
            return (
              <button
                key={tipo}
                type="button"
                role="radio"
                aria-checked={selecionado}
                onClick={() => {
                  setTipoNegocio(tipo)
                  if (erroTipo) setErroTipo('')
                }}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 ${classeCartao(selecionado, Boolean(erroTipo))}`}
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    selecionado
                      ? 'bg-brand-gold text-primary-foreground'
                      : 'bg-surface-elevated text-muted-foreground'
                  }`}
                >
                  <Icone className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {tipo}
              </button>
            )
          })}
        </div>
        {erroTipo ? (
          <p role="alert" className="text-xs text-destructive">
            {erroTipo}
          </p>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${formId}-nome`} className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">Nome do negócio</span>
          <span className="text-xs font-normal leading-relaxed text-muted-foreground">
            É o nome que seus clientes vão ver na página de agendamento.
          </span>
        </label>
        <input
          id={`${formId}-nome`}
          name="nomeNegocio"
          type="text"
          value={nomeNegocio}
          maxLength={120}
          autoComplete="organization"
          aria-invalid={Boolean(erroNome)}
          aria-describedby={`${formId}-nome-ajuda${erroNome ? ` ${formId}-nome-erro` : ''}`}
          onChange={(event) => {
            setNomeNegocio(event.target.value)
            if (erroNome) setErroNome('')
          }}
          placeholder="Ex.: Barbearia Dom Rafael"
          className={`h-11 w-full rounded-xl border bg-surface-subtle px-3.5 text-sm text-foreground outline-none transition placeholder:text-text-subtle focus:ring-2 ${
            erroNome
              ? 'border-destructive focus:border-destructive focus:ring-destructive/30'
              : 'border-input focus:border-brand-gold/60 focus:ring-ring/30'
          }`}
        />
        <p id={`${formId}-nome-ajuda`} className="sr-only">
          É o nome que seus clientes vão ver na página de agendamento.
        </p>
        {erroNome ? (
          <p id={`${formId}-nome-erro`} role="alert" className="text-xs text-destructive">
            {erroNome}
          </p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2.5" aria-required="true">
        <legend className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">
            Quantas pessoas atendem clientes, contando com você?
          </span>
          <span className="text-xs font-normal leading-relaxed text-muted-foreground">
            Com isso a gente já deixa a equipe encaminhada na próxima etapa.
          </span>
        </legend>
        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          role="radiogroup"
          aria-label="Tamanho da equipe"
        >
          {TAMANHOS_EQUIPE.map((opcao) => {
            const selecionado = tamanhoEquipe === opcao
            return (
              <button
                key={opcao}
                type="button"
                role="radio"
                aria-checked={selecionado}
                onClick={() => {
                  setTamanhoEquipe(opcao)
                  if (erroEquipe) setErroEquipe('')
                }}
                className={`flex items-center justify-between gap-2 rounded-full border px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 ${classeCartao(selecionado, Boolean(erroEquipe))}`}
              >
                <span>{opcao}</span>
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    selecionado
                      ? 'border-brand-gold bg-brand-gold text-primary-foreground'
                      : 'border-border bg-transparent'
                  }`}
                  aria-hidden="true"
                >
                  {selecionado ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                </span>
              </button>
            )
          })}
        </div>
        {erroEquipe ? (
          <p role="alert" className="text-xs text-destructive">
            {erroEquipe}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">
            O que você mais quer resolver agora?{' '}
            <span className="font-normal text-muted-foreground">(opcional)</span>
          </span>
          <span className="text-xs font-normal leading-relaxed text-muted-foreground">
            Marque quantos quiser. Assim mostramos primeiro o que importa para você.
          </span>
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="Objetivos opcionais">
          {OBJETIVOS_INICIAIS.map((objetivo) => {
            const selecionado = objetivos.includes(objetivo)
            return (
              <button
                key={objetivo}
                type="button"
                aria-pressed={selecionado}
                onClick={() => alternarObjetivo(objetivo)}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/50 ${classeCartao(selecionado)}`}
              >
                <span>{objetivo}</span>
                <span
                  className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    selecionado
                      ? 'border-brand-gold bg-brand-gold text-primary-foreground'
                      : 'border-border bg-transparent'
                  }`}
                  aria-hidden="true"
                >
                  {selecionado ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      {erroGeral ? (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          {erroGeral}
        </p>
      ) : null}

      <div
        className={`mt-1 flex flex-col-reverse gap-2.5 sm:flex-row ${onVoltar ? 'sm:justify-between' : 'sm:justify-end'}`}
      >
        {onVoltar ? (
          <button
            type="button"
            onClick={onVoltar}
            disabled={enviando}
            className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface-subtle px-5 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold/40 disabled:opacity-60"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar
          </button>
        ) : null}
        <button
          type="submit"
          disabled={enviando}
          aria-busy={enviando}
          className="font-heading inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Salvando…</span>
            </>
          ) : (
            <>
              <span>Continuar</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  )
}
