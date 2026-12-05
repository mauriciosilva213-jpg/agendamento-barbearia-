'use client'

import { Check, MessageCircle, Save } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { gerarLinkWhatsappLembrete } from '@/utils/clientes'
import {
  TIPOS_LEMBRETE_MANUAL,
  VARIAVEIS_LEMBRETE,
  aplicarVariaveisLembrete,
  configLembreteManualPadrao,
  lerConfigLembreteManual,
  rotuloTipoLembrete,
  salvarConfigLembreteManual,
  type TextosLembreteManual,
  type TipoLembreteManual,
  valoresExemploLembrete,
} from '@/utils/lembretes-manuais'
import { formatarDataCurta, formatarPreco, horarioJaPassou } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'

export function LembretesPainel({
  agenda,
  nomeBarbearia,
  barbeariaId,
}: {
  agenda: AgendamentoDetalhado[]
  nomeBarbearia: string
  barbeariaId: string
}) {
  const baseId = useId()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [aba, setAba] = useState<TipoLembreteManual>('confirmacao')
  const [ativo, setAtivo] = useState<TipoLembreteManual>('confirmacao')
  const [textos, setTextos] = useState<TextosLembreteManual>(configLembreteManualPadrao().textos)
  const [salvo, setSalvo] = useState(false)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const config = lerConfigLembreteManual(barbeariaId)
    setAtivo(config.ativo)
    setTextos(config.textos)
    setAba(config.ativo)
  }, [barbeariaId])

  const textoAtual = textos[aba]
  const preview = useMemo(
    () => aplicarVariaveisLembrete(textoAtual, valoresExemploLembrete(nomeBarbearia)),
    [textoAtual, nomeBarbearia],
  )

  const agora = new Date()
  const proximos = agenda
    .filter((item) => item.status === 'Agendado' && !horarioJaPassou(item.data, item.horario, agora))
    .sort((a, b) => a.data.localeCompare(b.data) || a.horario.localeCompare(b.horario))

  function atualizarTexto(valor: string) {
    setTextos((atual) => ({ ...atual, [aba]: valor }))
    setSalvo(false)
    setAviso('')
  }

  function inserirVariavel(token: string) {
    const campo = textareaRef.current
    if (!campo) {
      atualizarTexto(`${textoAtual}${token}`)
      return
    }
    const inicio = campo.selectionStart ?? textoAtual.length
    const fim = campo.selectionEnd ?? textoAtual.length
    const proximo = `${textoAtual.slice(0, inicio)}${token}${textoAtual.slice(fim)}`
    atualizarTexto(proximo)
    requestAnimationFrame(() => {
      campo.focus()
      const cursor = inicio + token.length
      campo.setSelectionRange(cursor, cursor)
    })
  }

  function salvar() {
    salvarConfigLembreteManual({ ativo, textos }, barbeariaId)
    setSalvo(true)
    setAviso('Lembretes manuais salvos neste dispositivo.')
  }

  function definirComoAtivo() {
    setAtivo(aba)
    setSalvo(false)
    setAviso('')
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-brand-gold uppercase">
          Relacionamento
        </p>
        <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-foreground">
          Lembretes
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Personalize os lembretes manuais e configure os lembretes automáticos via WhatsApp.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-brand-gold">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-base font-semibold text-foreground">
                Lembrete manual da agenda
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Usado no botão &quot;Enviar lembrete&quot;. Personalize com variáveis e salve o modelo
                ativo.
              </p>
            </div>
          </div>
          <Button type="button" size="sm" onClick={salvar}>
            <Save className="h-4 w-4" />
            Salvar
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Tipos de lembrete manual"
            className="flex flex-wrap gap-2"
          >
            {TIPOS_LEMBRETE_MANUAL.map((item) => {
              const selecionada = aba === item.id
              return (
                <button
                  key={item.id}
                  id={`${baseId}-aba-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selecionada}
                  aria-controls={`${baseId}-painel-${item.id}`}
                  onClick={() => setAba(item.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selecionada
                      ? 'border-brand-gold bg-brand-gold/10 text-foreground'
                      : 'border-border bg-surface-subtle text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {selecionada ? <Check className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" /> : null}
                  {item.rotulo}
                </button>
              )
            })}
          </div>

          {ativo === aba ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              <Check className="h-3 w-3" aria-hidden="true" />
              Ativo (padrão)
            </span>
          ) : (
            <button
              type="button"
              onClick={definirComoAtivo}
              className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Definir como ativo
            </button>
          )}
        </div>

        <div
          id={`${baseId}-painel-${aba}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-aba-${aba}`}
          className="mt-4"
        >
          <label htmlFor={`${baseId}-texto`} className="text-sm font-medium text-foreground">
            {rotuloTipoLembrete(aba)}
          </label>
          <textarea
            ref={textareaRef}
            id={`${baseId}-texto`}
            value={textoAtual}
            onChange={(event) => atualizarTexto(event.target.value)}
            rows={7}
            className={cn(classeCampo, 'mt-2 min-h-[10rem] resize-y font-mono text-sm leading-relaxed')}
            spellCheck
          />

          <p className="mt-3 text-xs text-muted-foreground">
            Toque em uma variável para inserir no texto...
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {VARIAVEIS_LEMBRETE.map((variavel) => (
              <button
                key={variavel.id}
                type="button"
                onClick={() => inserirVariavel(variavel.token)}
                className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {variavel.rotulo}{' '}
                <span className="text-muted-foreground">{variavel.token}</span>
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-border bg-surface-subtle px-4 py-3">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Pré-visualização
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {preview}
            </p>
          </div>

          {aviso ? (
            <p
              role="status"
              className={cn(
                'mt-3 text-sm',
                salvo ? 'text-emerald-700' : 'text-muted-foreground',
              )}
            >
              {aviso}
            </p>
          ) : null}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="font-heading text-sm font-semibold text-foreground">
          Enviar lembrete agora
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Abre o WhatsApp com o modelo ativo ({rotuloTipoLembrete(ativo).toLowerCase()}).
        </p>

        {proximos.length === 0 ? (
          <p className="mt-4 rounded-lg border border-border bg-surface-subtle px-4 py-5 text-sm text-muted-foreground">
            Não há agendamentos futuros para lembrar. Quando um cliente marcar um horário, ele
            aparece aqui.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {proximos.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-surface-subtle p-4"
              >
                <div>
                  <p className="font-heading text-sm font-semibold text-foreground">
                    {item.clienteNome}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatarTelefone(item.telefone)} · {item.servicoNome} · {item.profissionalNome}
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {formatarDataCurta(item.data)} às {item.horario} · {formatarPreco(item.preco)}
                  </p>
                </div>
                <a
                  href={gerarLinkWhatsappLembrete(item, nomeBarbearia, barbeariaId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Enviar lembrete
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
