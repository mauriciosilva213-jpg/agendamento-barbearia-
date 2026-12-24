'use client'

import { useState } from 'react'

import {
  carregarDestinatariosComunicadoPlataforma,
  descadastrarContatoComunicadoPlataforma,
  enviarComunicadoTesteGratisPlataforma,
  enviarComunicadoTestePlataforma,
} from '@/app/acoes'
import { Button, buttonVariants } from '@/components/ui/button'
import { Aviso, classeCampo } from '@/components/ui-app'
import type { CanalComunicado } from '@/services/comunicados'
import { DIAS_TESTE } from '@/utils/assinatura-teste'
import {
  linkWhatsappComunicado,
  montarTextoWhatsappComunicado,
} from '@/utils/comunicado-whatsapp'
import { formatarTelefone } from '@/utils/telefone'

type ItemWhatsapp = {
  chave: string
  nome: string
  telefone: string
  link: string
}

const ASSUNTO_PADRAO = `Boa notícia: seu teste grátis na BarberGold agora tem ${DIAS_TESTE} dias`

const CORPO_PADRAO = `Olá, {nome}! 👋

Obrigado por testar a BarberGold. Ampliamos o período de teste grátis de 7 para ${DIAS_TESTE} dias, com todos os recursos do Gold Premium e sem cartão de crédito.

Aproveite para configurar seus serviços, cadastrar a equipe e compartilhar o link de agendamento com seus clientes.

Qualquer dúvida, é só responder esta mensagem.

Equipe BarberGold`

const OPCOES_CANAL: { id: CanalComunicado; rotulo: string }[] = [
  { id: 'whatsapp', rotulo: 'WhatsApp' },
  { id: 'email', rotulo: 'E-mail' },
  { id: 'ambos', rotulo: 'WhatsApp + E-mail' },
]

export function ComunicadoPlataforma() {
  const [canal, setCanal] = useState<CanalComunicado>('whatsapp')
  const [assunto, setAssunto] = useState(ASSUNTO_PADRAO)
  const [corpo, setCorpo] = useState(CORPO_PADRAO)
  const [emailTeste, setEmailTeste] = useState('')
  const [telefoneTeste, setTelefoneTeste] = useState('')
  const [totalDestinatarios, setTotalDestinatarios] = useState<number | null>(null)
  const [confirmando, setConfirmando] = useState(false)
  const [processando, setProcessando] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [listaWhatsapp, setListaWhatsapp] = useState<ItemWhatsapp[] | null>(null)
  const [jaEnviadosWhatsapp, setJaEnviadosWhatsapp] = useState<string[]>([])

  const usaWhatsapp = canal !== 'email'
  const usaEmail = canal !== 'whatsapp'
  const testePronto =
    (!usaWhatsapp || telefoneTeste.trim().length > 0) && (!usaEmail || emailTeste.trim().length > 0)

  function limparStatus() {
    setErro('')
    setAviso('')
  }

  function trocarCanal(proximo: CanalComunicado) {
    setCanal(proximo)
    setConfirmando(false)
    limparStatus()
  }

  async function contarDestinatarios() {
    limparStatus()
    setProcessando(true)
    try {
      const resultado = await carregarDestinatariosComunicadoPlataforma()
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      const elegiveis = resultado.valor.filter(
        (item) => (usaWhatsapp && item.telefone) || (usaEmail && item.email),
      )
      setTotalDestinatarios(elegiveis.length)
      setConfirmando(true)
    } finally {
      setProcessando(false)
    }
  }

  /** Gera um link wa.me por contato com a mensagem já personalizada (usa o texto atual). */
  async function listarParaWhatsapp() {
    limparStatus()
    setProcessando(true)
    try {
      const resultado = await carregarDestinatariosComunicadoPlataforma()
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      const urlPainel = window.location.origin
      const itens: ItemWhatsapp[] = []
      for (const item of resultado.valor) {
        if (!item.telefone) continue
        const link = linkWhatsappComunicado(
          item.telefone,
          montarTextoWhatsappComunicado(item.nome, corpo, urlPainel),
        )
        if (link) itens.push({ chave: item.telefone, nome: item.nome, telefone: item.telefone, link })
      }
      setListaWhatsapp(itens)
      setJaEnviadosWhatsapp([])
      if (itens.length === 0) setAviso('Nenhum contato com WhatsApp válido na base.')
    } finally {
      setProcessando(false)
    }
  }

  function marcarEnviadoWhatsapp(chave: string) {
    setJaEnviadosWhatsapp((atual) => (atual.includes(chave) ? atual : [...atual, chave]))
  }

  async function descadastrarWhatsapp(item: ItemWhatsapp) {
    limparStatus()
    setProcessando(true)
    try {
      const resultado = await descadastrarContatoComunicadoPlataforma(item.telefone, 'telefone')
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      setListaWhatsapp((atual) => (atual ? atual.filter((x) => x.chave !== item.chave) : atual))
      setJaEnviadosWhatsapp((atual) => atual.filter((x) => x !== item.chave))
      setAviso(`${item.nome} (${formatarTelefone(item.telefone)}) removido da lista de comunicados.`)
    } finally {
      setProcessando(false)
    }
  }

  async function enviarTeste() {
    limparStatus()
    setProcessando(true)
    try {
      const resultado = await enviarComunicadoTestePlataforma(
        canal,
        { email: emailTeste, telefone: telefoneTeste },
        assunto,
        corpo,
      )
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      setAviso(`Teste enviado para ${resultado.valor.destinos.join(' e ')}.`)
    } finally {
      setProcessando(false)
    }
  }

  async function enviarParaTodos() {
    limparStatus()
    setProcessando(true)
    try {
      const resultado = await enviarComunicadoTesteGratisPlataforma(canal, assunto, corpo)
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      const { whatsappEnviados, emailEnviados, falhas } = resultado.valor
      const partes = [
        usaWhatsapp ? `${whatsappEnviados} WhatsApp` : null,
        usaEmail ? `${emailEnviados} e-mail` : null,
      ].filter(Boolean)
      setAviso(
        `Comunicado enviado: ${partes.join(' · ')}.` +
          (falhas.length ? ` Falhou para: ${falhas.join(', ')}.` : ''),
      )
      setConfirmando(false)
    } finally {
      setProcessando(false)
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <div>
        <h2 className="font-medium">Comunicado para contas em teste grátis</h2>
        <p className="text-xs text-muted-foreground">
          Envia para todos os cadastros não rejeitados (WhatsApp informado no cadastro e/ou e-mail
          confirmado). Use <code>{'{nome}'}</code> para o primeiro nome. Mande um teste antes.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Canal de envio">
        {OPCOES_CANAL.map((opcao) => (
          <Button
            key={opcao.id}
            type="button"
            size="sm"
            variant={canal === opcao.id ? 'default' : 'outline'}
            role="radio"
            aria-checked={canal === opcao.id}
            onClick={() => trocarCanal(opcao.id)}
          >
            {opcao.rotulo}
          </Button>
        ))}
      </div>

      {usaWhatsapp ? (
        <p className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-muted-foreground">
          Pela Meta Cloud API, texto livre só chega para quem falou com o número nas últimas 24h;
          fora disso a Meta exige template aprovado. Via webhook (Evolution/Z-API) envia normalmente.
        </p>
      ) : null}

      {usaEmail ? (
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Assunto do e-mail
          <input
            className={classeCampo}
            value={assunto}
            maxLength={150}
            onChange={(event) => setAssunto(event.target.value)}
          />
        </label>
      ) : null}

      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        Mensagem
        <textarea
          className={`${classeCampo} h-56 py-2 leading-relaxed`}
          value={corpo}
          maxLength={4000}
          onChange={(event) => setCorpo(event.target.value)}
        />
      </label>

      <div className="flex flex-wrap items-end gap-2">
        {usaWhatsapp ? (
          <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-muted-foreground">
            WhatsApp para teste
            <input
              className={classeCampo}
              type="tel"
              placeholder="24 99999 9999"
              value={telefoneTeste}
              onChange={(event) => setTelefoneTeste(event.target.value)}
            />
          </label>
        ) : null}
        {usaEmail ? (
          <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-muted-foreground">
            E-mail para teste
            <input
              className={classeCampo}
              type="email"
              placeholder="voce@email.com"
              value={emailTeste}
              onChange={(event) => setEmailTeste(event.target.value)}
            />
          </label>
        ) : null}
        <Button
          type="button"
          variant="outline"
          disabled={processando || !testePronto}
          onClick={() => void enviarTeste()}
        >
          Enviar teste
        </Button>
        {usaWhatsapp ? (
          <Button
            type="button"
            variant="outline"
            disabled={processando}
            onClick={() => void listarParaWhatsapp()}
          >
            Lista para WhatsApp
          </Button>
        ) : null}
        <Button type="button" disabled={processando} onClick={() => void contarDestinatarios()}>
          Enviar para todos…
        </Button>
      </div>

      {usaWhatsapp && listaWhatsapp !== null && listaWhatsapp.length > 0 ? (
        <div className="flex flex-col gap-2 rounded-lg border border-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>
              {jaEnviadosWhatsapp.length} de {listaWhatsapp.length} enviados. Clique em &quot;Abrir
              no WhatsApp&quot;, confira a mensagem e aperte enviar.
            </span>
            <Button type="button" variant="outline" size="sm" onClick={() => setListaWhatsapp(null)}>
              Fechar lista
            </Button>
          </div>
          <ul className="flex max-h-96 flex-col divide-y divide-border overflow-y-auto">
            {listaWhatsapp.map((item) => {
              const enviado = jaEnviadosWhatsapp.includes(item.chave)
              return (
                <li key={item.chave} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {item.nome}{' '}
                    <span className="text-xs text-muted-foreground">
                      {formatarTelefone(item.telefone)}
                    </span>
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => marcarEnviadoWhatsapp(item.chave)}
                      className={buttonVariants({
                        variant: enviado ? 'ghost' : 'default',
                        size: 'sm',
                      })}
                    >
                      {enviado ? 'Enviado' : 'Abrir no WhatsApp'}
                    </a>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={processando}
                      onClick={() => void descadastrarWhatsapp(item)}
                    >
                      Descadastrar
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {confirmando && totalDestinatarios !== null ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-gold/40 bg-brand-gold/10 px-3 py-2 text-sm">
          <span>
            {totalDestinatarios === 0
              ? 'Nenhum destinatário elegível para este canal.'
              : `Confirmar envio para ${totalDestinatarios} conta(s)? Essa ação não pode ser desfeita.`}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={processando}
              onClick={() => setConfirmando(false)}
            >
              Cancelar
            </Button>
            {totalDestinatarios > 0 ? (
              <Button
                type="button"
                size="sm"
                disabled={processando}
                onClick={() => void enviarParaTodos()}
              >
                {processando ? 'Enviando…' : 'Confirmar envio'}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {erro ? <Aviso>{erro}</Aviso> : null}
      {aviso ? (
        <p className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm">{aviso}</p>
      ) : null}
    </section>
  )
}
