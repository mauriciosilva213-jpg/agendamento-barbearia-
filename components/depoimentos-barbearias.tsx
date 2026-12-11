import { Quote, Star, UserRound } from 'lucide-react'

import {
  DEPOIMENTOS_BARBEARIAS,
  type DepoimentoBarbearia,
} from '@/constants/depoimentos-barbearias'

function iniciais(nome: string) {
  return nome
    .split(' ')
    .filter((parte) => parte.trim().length > 0)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase() ?? '')
    .join('')
}

function CardDepoimento({
  texto,
  nota = 5,
  responsavel,
  estabelecimento,
  cidade,
  foto,
  modelo = false,
}: DepoimentoBarbearia & { modelo?: boolean }) {
  const estrelas = Math.max(0, Math.min(5, Math.round(nota)))
  const letras = iniciais(responsavel)

  return (
    <figure
      className="flex h-full flex-col rounded-2xl border border-brand-gold/30 bg-card p-6"
      aria-label={modelo ? 'Modelo de como o relato vai aparecer' : undefined}
    >
      <div className="flex items-start justify-between gap-4">
        <Quote className="h-6 w-6 text-brand-gold/70" strokeWidth={1.75} aria-hidden="true" />
        <div
          className="flex items-center gap-1"
          aria-label={modelo ? 'A nota aparece em estrelas' : `${estrelas} de 5 estrelas`}
        >
          {Array.from({ length: 5 }, (_, indice) => (
            <Star
              key={indice}
              className={`h-4 w-4 ${
                indice < estrelas
                  ? 'fill-[#E8C56A] text-[#E8C56A]'
                  : 'fill-transparent text-brand-gold/30'
              }`}
              strokeWidth={1.5}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      <blockquote className="mt-5 flex-1">
        <p className="text-[15px] leading-relaxed text-foreground/90 italic">“{texto}”</p>
      </blockquote>

      <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
        {foto ? (
          <img src={foto} alt="" className="h-11 w-11 rounded-full object-cover" />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-elevated text-xs font-bold text-brand-gold">
            {modelo || !letras ? (
              <UserRound className="h-5 w-5" aria-hidden="true" />
            ) : (
              letras
            )}
          </span>
        )}
        <div className="min-w-0">
          <p className="font-heading truncate text-sm font-bold text-foreground">{responsavel}</p>
          <p className="truncate text-sm text-muted-foreground">{estabelecimento}</p>
          <p className="truncate text-sm text-brand-gold">{cidade}</p>
        </div>
      </figcaption>
    </figure>
  )
}

const MODELO_DEPOIMENTO: DepoimentoBarbearia = {
  id: 'modelo',
  texto: 'O primeiro relato autorizado de uma barbearia aparece neste formato.',
  responsavel: 'Responsável',
  estabelecimento: 'Barbearia',
  cidade: 'Cidade',
  nota: 5,
}

export function DepoimentosBarbearias() {
  const depoimentos = DEPOIMENTOS_BARBEARIAS

  return (
    <section id="experiencias" aria-labelledby="titulo-experiencias" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold tracking-wider text-brand-gold uppercase">
          BarberGold · experiências
        </p>
        <h2
          id="titulo-experiencias"
          className="font-heading text-[clamp(1.5rem,2.6vw,2.125rem)] leading-tight font-bold text-foreground"
        >
          As primeiras experiências das barbearias
        </h2>
        <p className="max-w-3xl text-[clamp(0.95rem,1.3vw,1.0625rem)] leading-relaxed text-muted-foreground">
          Cada relato autorizado entra neste card, com a nota, o texto, a foto, o responsável, a
          barbearia e a cidade.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {depoimentos.length > 0 ? (
          depoimentos.map((depoimento) => (
            <CardDepoimento key={depoimento.id} {...depoimento} />
          ))
        ) : (
          <CardDepoimento {...MODELO_DEPOIMENTO} modelo />
        )}
      </div>
    </section>
  )
}
