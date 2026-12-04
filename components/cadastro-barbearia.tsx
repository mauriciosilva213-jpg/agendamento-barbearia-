'use client'

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Mail,
  MessageCircle,
  Phone,
  Scissors,
  ShieldCheck,
  Store,
  Tag,
  User,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { solicitarCadastroBarbearia } from '@/app/acoes'
import { QrCodePix } from '@/components/qrcode-pix'
import type { SolicitacaoCadastro } from '@/models/tipos'
import { obterValorPlano } from '@/utils/pix'
import { apenasDigitos, formatarTelefone, telefoneValido } from '@/utils/telefone'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ROTA_CLIENTE_DEMO = '/b/romulo-barber'

const PLANOS_DISPONIVEIS = [
  { id: 'Gold Start', rotulo: 'Gold Start — R$ 49,90/mês' },
  { id: 'Gold Pro', rotulo: 'Gold Pro — R$ 89,90/mês (Sugestão)' },
  { id: 'Gold Premium', rotulo: 'Gold Premium — R$ 149,90/mês' },
] as const

const PIX_CHAVE = process.env.NEXT_PUBLIC_BARBERGOLD_PIX_CHAVE?.trim() ?? ''
const PIX_TITULAR = process.env.NEXT_PUBLIC_BARBERGOLD_PIX_TITULAR?.trim() ?? 'BarberGold'
const WHATSAPP_COMERCIAL = apenasDigitos(
  process.env.NEXT_PUBLIC_BARBERGOLD_WHATSAPP_COMERCIAL ?? '',
)

function formatarCelularInput(valor: string): string {
  const digitos = apenasDigitos(valor).slice(0, 11)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`
  if (digitos.length <= 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
}

export function FormularioCadastroBarbearia() {
  const [nomeResponsavel, setNomeResponsavel] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [nomeNegocio, setNomeNegocio] = useState('')
  const [planoInteresse, setPlanoInteresse] = useState<string>('Gold Pro')
  const [mostrarCupom, setMostrarCupom] = useState(false)
  const [cupomInformado, setCupomInformado] = useState('')
  const [cienciaTermos, setCienciaTermos] = useState(false)
  const [pixCopiado, setPixCopiado] = useState(false)

  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [solicitacaoCriada, setSolicitacaoCriada] = useState<SolicitacaoCadastro | null>(null)

  function validarNoNavegador(): string | null {
    const resp = nomeResponsavel.trim()
    if (resp.length < 3 || resp.length > 120) {
      return 'Informe o nome completo do responsável (entre 3 e 120 caracteres).'
    }

    if (!telefoneValido(telefone)) {
      return 'Informe um celular válido com DDD (10 ou 11 dígitos).'
    }

    const emailLimpo = email.trim().toLowerCase()
    if (!REGEX_EMAIL.test(emailLimpo) || emailLimpo.length > 160) {
      return 'Informe um e-mail válido.'
    }

    const negocio = nomeNegocio.trim()
    if (negocio.length < 3 || negocio.length > 120) {
      return 'Informe o nome do negócio (entre 3 e 120 caracteres).'
    }

    if (cupomInformado.trim().length > 40) {
      return 'O código de cupom deve ter no máximo 40 caracteres.'
    }

    if (!cienciaTermos) {
      return 'Marque a caixa obrigatória sobre os Termos de Uso e a Política de Privacidade.'
    }

    return null
  }

  async function aoEnviar(event: React.FormEvent) {
    event.preventDefault()
    if (enviando) return

    const erroLocal = validarNoNavegador()
    if (erroLocal) {
      setErro(erroLocal)
      return
    }

    setEnviando(true)
    setErro('')

    try {
      const resultado = await solicitarCadastroBarbearia({
        nomeResponsavel,
        telefone,
        email,
        nomeNegocio,
        planoInteresse,
        cupomInformado: mostrarCupom ? cupomInformado : '',
        cienciaTermos,
      })

      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }

      setSolicitacaoCriada(resultado.valor)
    } catch {
      setErro('Não foi possível registrar sua solicitação agora. Tente novamente em instantes.')
    } finally {
      setEnviando(false)
    }
  }

  if (solicitacaoCriada) {
    return (
      <div className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-md shadow-black/15 sm:p-8">
        <div className="flex flex-col gap-3">
          <Link href="/para-barbearias" className="w-fit lg:hidden">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-9 w-auto object-contain"
            />
          </Link>

          <span className="font-heading inline-flex w-fit items-center gap-1.5 rounded-full border border-brand-gold/35 bg-surface-subtle px-3 py-1 text-[11px] font-semibold tracking-wider text-brand-gold uppercase">
            <Clock className="h-3.5 w-3.5" />
            Pendente de aprovação
          </span>

          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-brand-gold" />
            <div>
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
                Solicitação recebida
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Seu pedido de cadastro foi registrado e aguarda análise da equipe BarberGold.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface-subtle p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Negócio</span>
            <span className="font-heading font-semibold text-foreground">
              {solicitacaoCriada.nomeNegocio}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Responsável</span>
            <span className="font-medium text-foreground">{solicitacaoCriada.nomeResponsavel}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Celular</span>
            <span className="font-medium text-foreground">
              {formatarTelefone(solicitacaoCriada.telefone)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">E-mail</span>
            <span className="font-medium text-foreground">{solicitacaoCriada.email}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Status</span>
            <span className="font-heading font-semibold text-brand-gold">
              Pendente de aprovação
            </span>
          </div>
          {solicitacaoCriada.planoInteresse ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Plano de interesse</span>
              <span className="font-medium text-foreground">{solicitacaoCriada.planoInteresse}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Protocolo</span>
            <span className="font-mono text-[11px] text-foreground">
              #{solicitacaoCriada.id.slice(0, 8).toUpperCase()}
            </span>
          </div>
          {solicitacaoCriada.cupomInformado ? (
            <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
              <span className="text-muted-foreground">Cupom informado</span>
              <span className="font-medium text-foreground">
                {solicitacaoCriada.cupomInformado} (sem desconto automático)
              </span>
            </div>
          ) : null}
        </div>

        {/* Pagamento via Pix (confirmação manual na plataforma) */}
        <div className="flex flex-col gap-2.5 rounded-2xl border border-brand-gold/30 bg-surface-subtle p-4 text-xs">
          <p className="font-heading font-semibold text-foreground">
            Pagamento via Pix (confirmação manual)
          </p>
          {PIX_CHAVE ? (
            <>
              <QrCodePix
                chave={PIX_CHAVE}
                titular={PIX_TITULAR}
                valor={obterValorPlano(solicitacaoCriada.planoInteresse)}
                txid={`BG${solicitacaoCriada.id.slice(0, 8).toUpperCase()}`}
                compacto
              />
              <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground">Chave Pix · {PIX_TITULAR}</p>
                  <p className="truncate font-mono text-xs font-semibold text-foreground">
                    {PIX_CHAVE}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(PIX_CHAVE)
                    setPixCopiado(true)
                    setTimeout(() => setPixCopiado(false), 2500)
                  }}
                  className="font-heading inline-flex shrink-0 items-center gap-1 rounded-lg border border-brand-gold/35 bg-brand-gold/10 px-2.5 py-1.5 text-[11px] font-semibold text-brand-gold transition hover:bg-brand-gold/20"
                >
                  {pixCopiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{pixCopiado ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
              {WHATSAPP_COMERCIAL ? (
                <a
                  href={`https://wa.me/${WHATSAPP_COMERCIAL.startsWith('55') ? WHATSAPP_COMERCIAL : `55${WHATSAPP_COMERCIAL}`}?text=${encodeURIComponent(
                    `Olá! Acabei de solicitar o cadastro da barbearia "${solicitacaoCriada.nomeNegocio}" (Protocolo #${solicitacaoCriada.id.slice(0, 8).toUpperCase()}, plano ${solicitacaoCriada.planoInteresse ?? 'a definir'}). Segue o comprovante do Pix para validação na plataforma BarberGold.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-heading inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-brand-gold/40 bg-brand-gold/15 px-4 text-xs font-semibold text-brand-gold transition hover:bg-brand-gold/25"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Enviar comprovante no WhatsApp</span>
                </a>
              ) : null}
            </>
          ) : (
            <p className="leading-relaxed text-muted-foreground">
              A chave Pix comercial ainda será configurada pela equipe BarberGold. Assim que o
              pagamento for combinado e confirmado pelo administrador da plataforma, sua barbearia
              será liberada.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 rounded-2xl border border-brand-gold/25 bg-surface-subtle p-4 text-xs leading-relaxed text-muted-foreground">
          <p className="font-heading font-semibold text-foreground">Próximos passos</p>
          <p>
            Nenhuma barbearia, acesso administrativo ou notificação WhatsApp foi ativado
            automaticamente. O cadastro só será validado na plataforma após a confirmação do
            pagamento pelo administrador da plataforma. Depois da validação e da verificação do
            seu e-mail, enviaremos o fluxo seguro para definição de senha e liberação do painel.
          </p>
          {solicitacaoCriada.termosPendentesPublicacao ? (
            <p className="border-t border-border pt-2 text-amber-400/90">
              Aceite legal ainda não concluído: os documentos oficiais de Termos de Uso e Política
              de Privacidade precisam ser definidos e publicados antes da ativação pública.
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5">
          <Link
            href="/entrar"
            className="font-heading inline-flex h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-105"
          >
            Ir para acessar conta
          </Link>
          <Link
            href={ROTA_CLIENTE_DEMO}
            className="font-heading inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-surface-subtle px-6 text-sm font-semibold text-foreground transition hover:border-brand-gold/35 hover:bg-surface-elevated"
          >
            <Scissors className="h-4 w-4 text-brand-gold" />
            <span>Explorar barbearia demo (Rômulo Barber)</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex w-full max-w-[430px] flex-col gap-3.5 rounded-3xl border border-border bg-card p-5 shadow-md shadow-black/15 sm:p-6 lg:px-7 lg:py-5">
      <div className="flex flex-col gap-1.5">
        <Link href="/para-barbearias" className="w-fit lg:hidden">
          <img
            src="/brand/barbergold-logo-horizontal.png"
            alt="BarberGold Gestão Inteligente"
            className="h-8 w-auto object-contain"
          />
        </Link>

        <span className="font-heading inline-flex w-fit items-center gap-1.5 rounded-full border border-brand-gold/30 bg-surface-subtle px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-brand-gold uppercase">
          <ShieldCheck className="h-3 w-3" />
          Solicitação de cadastro
        </span>

        <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Cadastre sua barbearia
        </h1>

        <p className="text-xs leading-snug text-muted-foreground">
          Envie seus dados para análise. O cadastro só é validado após confirmação do pagamento
          pelo administrador da plataforma e verificação do e-mail.
        </p>
      </div>

      <form className="flex flex-col gap-2.5" onSubmit={aoEnviar} noValidate>
        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Nome completo do responsável</span>
          <div className="relative">
            <User
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="text"
              value={nomeResponsavel}
              onChange={(event) => {
                setNomeResponsavel(event.target.value)
                if (erro) setErro('')
              }}
              placeholder="Ex.: Carlos Eduardo Silva"
              autoComplete="name"
              required
              minLength={3}
              maxLength={120}
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Celular</span>
          <div className="relative">
            <Phone
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="tel"
              inputMode="tel"
              value={telefone}
              onChange={(event) => {
                setTelefone(formatarCelularInput(event.target.value))
                if (erro) setErro('')
              }}
              placeholder="(11) 99999-9999"
              autoComplete="tel"
              required
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>E-mail</span>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (erro) setErro('')
              }}
              placeholder="contato@suabarbearia.com"
              autoComplete="email"
              required
              maxLength={160}
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Nome do negócio</span>
          <div className="relative">
            <Store
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle"
            />
            <input
              type="text"
              value={nomeNegocio}
              onChange={(event) => {
                setNomeNegocio(event.target.value)
                if (erro) setErro('')
              }}
              placeholder="Ex.: Barbearia Central"
              autoComplete="organization"
              required
              minLength={3}
              maxLength={120}
              className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle pr-3 pl-9.5 text-sm text-foreground placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1 text-[11px] font-medium text-muted-foreground">
          <span>Plano de interesse</span>
          <select
            value={planoInteresse}
            onChange={(event) => setPlanoInteresse(event.target.value)}
            className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle px-3 text-sm text-foreground outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
          >
            {PLANOS_DISPONIVEIS.map((plano) => (
              <option key={plano.id} value={plano.id}>
                {plano.rotulo}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setMostrarCupom((atual) => !atual)}
            aria-expanded={mostrarCupom}
            className="font-heading inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-brand-gold transition hover:underline"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>{mostrarCupom ? 'Ocultar campo de cupom' : 'Tenho cupom (opcional)'}</span>
          </button>

          {mostrarCupom ? (
            <div className="flex flex-col gap-1">
              <input
                type="text"
                value={cupomInformado}
                onChange={(event) => {
                  setCupomInformado(event.target.value.toUpperCase())
                  if (erro) setErro('')
                }}
                placeholder="Digite seu código (opcional)"
                maxLength={40}
                aria-label="Código de cupom opcional"
                className="h-9.5 w-full rounded-xl border border-input bg-surface-subtle px-3 text-sm text-foreground uppercase placeholder:normal-case placeholder:text-text-subtle outline-none transition focus:border-brand-gold/60 focus:ring-2 focus:ring-ring/30"
              />
              <p className="text-[11px] leading-snug text-text-subtle">
                Registrado apenas para análise; nenhum desconto é aplicado automaticamente.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-surface-subtle p-2.5">
          <label className="flex cursor-pointer items-start gap-2 text-[11px] leading-snug text-muted-foreground">
            <input
              type="checkbox"
              checked={cienciaTermos}
              onChange={(event) => {
                setCienciaTermos(event.target.checked)
                if (erro) setErro('')
              }}
              required
              className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-input accent-brand-gold"
            />
            <span>
              Declaro ciência dos{' '}
              <strong className="font-semibold text-foreground">Termos de Uso</strong> e da{' '}
              <strong className="font-semibold text-foreground">Política de Privacidade</strong>.
            </span>
          </label>

          <div
            role="note"
            className="flex items-start gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/5 px-2.5 py-1.5 text-[10.5px] leading-snug text-amber-200/90"
          >
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
            <span>
              Documentos legais pendentes de publicação oficial; o aceite definitivo só será
              concluído antes da abertura ao público.
            </span>
          </div>
        </div>

        {erro ? (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {erro}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={enviando}
          className="font-heading mt-0.5 inline-flex h-10 w-full items-center justify-center rounded-full bg-gradient-to-r from-brand-gold to-brand-gold-metallic px-6 text-sm font-bold text-primary-foreground shadow-sm transition duration-200 hover:brightness-105 disabled:opacity-60"
        >
          {enviando ? 'Enviando solicitação…' : 'Cadastrar negócio'}
        </button>
      </form>

      <div className="flex flex-col gap-2 border-t border-border pt-3 text-center text-xs text-muted-foreground">
        <p>
          Já tem conta?{' '}
          <Link
            href="/entrar"
            className="font-heading font-semibold text-brand-gold transition hover:underline"
          >
            Acesse sua conta
          </Link>
        </p>

        <div className="rounded-xl border border-border bg-surface-subtle px-3 py-2">
          <p className="text-[11px] text-muted-foreground">Deseja agendar como cliente?</p>
          <Link
            href={ROTA_CLIENTE_DEMO}
            className="font-heading mt-0.5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground transition hover:text-brand-gold"
          >
            <Scissors className="h-3.5 w-3.5 text-brand-gold" />
            <span>Agende serviços de beleza com facilidade</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
