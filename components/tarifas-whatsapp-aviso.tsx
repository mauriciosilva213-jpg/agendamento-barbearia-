import {
  LINK_TARIFAS_META_DOCS,
  LINK_TARIFAS_META_PT,
} from '@/constants/whatsapp-meta'

export function TarifasWhatsappAviso({
  nivelTitulo = 'h2',
}: {
  nivelTitulo?: 'h2' | 'h3'
}) {
  const Titulo = nivelTitulo

  return (
    <section
      id="tarifas-whatsapp"
      aria-labelledby="titulo-tarifas-whatsapp"
      className="rounded-2xl border border-brand-gold/35 bg-gradient-to-b from-brand-gold/10 to-surface-subtle/90 px-4 py-5 sm:px-5 sm:py-6"
    >
      <p className="text-[11px] font-bold tracking-wider text-brand-gold uppercase">
        Importante · WhatsApp
      </p>
      <Titulo
        id="titulo-tarifas-whatsapp"
        className="font-heading mt-1.5 text-base font-bold tracking-tight text-foreground sm:text-lg"
      >
        Tarifas do WhatsApp (Meta)
      </Titulo>
      <p className="mt-2 text-sm font-medium leading-relaxed text-foreground">
        A assinatura BarberGold e a fatura da Meta são contas separadas. O plano informa a cota de
        mensagens; a Meta cobra a barbearia por mensagem entregue.
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card/80 px-3 py-3">
          <p className="text-[11px] font-bold tracking-wide text-brand-gold uppercase">
            Utilidade (operacional)
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Lembretes e confirmações de horário. É o uso recomendado dos planos Pro e Premium —
            custo Meta bem menor.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card/80 px-3 py-3">
          <p className="text-[11px] font-bold tracking-wide text-foreground uppercase">
            Marketing (promoção)
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Campanhas, ofertas e reengajamento promocional. A Meta cobra tarifa própria, em geral
            bem mais alta — paga direto pela barbearia.
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
        A barbearia deverá conectar sua própria conta do WhatsApp Business Platform (Meta) e
        cadastrar uma forma de pagamento válida na Meta. As tarifas cobradas pela Meta pelo envio de
        mensagens são de responsabilidade da barbearia e serão pagas diretamente à Meta,
        separadamente da assinatura do BarberGold. A cobrança da Meta pode variar conforme a
        categoria da mensagem, o país do destinatário e as tarifas vigentes. A Meta cobra mensagens
        entregues de acordo com sua tabela atual. O BarberGold informa a quantidade de mensagens
        incluída no plano, mas não recebe nem define as tarifas cobradas pela Meta.
      </p>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
        Consulte a tabela vigente da Meta:{' '}
        <a
          href={LINK_TARIFAS_META_PT}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-brand-gold underline-offset-2 hover:underline"
        >
          preços em português
        </a>
        {' · '}
        <a
          href={LINK_TARIFAS_META_DOCS}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-brand-gold underline-offset-2 hover:underline"
        >
          documentação oficial
        </a>
        .
      </p>
    </section>
  )
}
