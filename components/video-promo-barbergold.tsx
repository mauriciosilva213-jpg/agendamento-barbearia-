export function VideoPromoBarberGold() {
  return (
    <section id="video" aria-labelledby="titulo-video" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
          BarberGold · vídeo
        </p>
        <h2
          id="titulo-video"
          className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground"
        >
          A gestão da barbearia no ritmo do atendimento
        </h2>
        <p className="max-w-3xl text-[clamp(0.95rem,1.3vw,1.0625rem)] leading-relaxed text-muted-foreground">
          Veja o clima da operação: agenda organizada, presença no celular e foco no cliente —
          com a BarberGold por trás.
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-brand-gold/25 bg-card shadow-md shadow-black/20">
        <video
          className="aspect-video w-full bg-black object-cover"
          controls
          playsInline
          preload="metadata"
          poster="/brand/salao-beleza-barbergold.jpg"
        >
          <source src="/videos/barbergold-promo.mp4" type="video/mp4" />
          Seu navegador não reproduz vídeo. Abra o arquivo em /videos/barbergold-promo.mp4.
        </video>
      </div>
    </section>
  )
}
