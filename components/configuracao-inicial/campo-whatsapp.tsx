'use client'

type Props = {
  id: string
  label: string
  valor: string
  onChange: (valor: string) => void
  ajuda?: string
  erro?: string
  opcional?: boolean
  placeholder?: string
}

function formatarCelularInput(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 11)
  if (digitos.length <= 2) return digitos
  if (digitos.length <= 6) return `${digitos.slice(0, 2)} ${digitos.slice(2)}`
  if (digitos.length <= 10) {
    return `${digitos.slice(0, 2)} ${digitos.slice(2, 6)} ${digitos.slice(6)}`
  }
  return `${digitos.slice(0, 2)} ${digitos.slice(2, 7)} ${digitos.slice(7)}`
}

export function CampoWhatsApp({
  id,
  label,
  valor,
  onChange,
  ajuda,
  erro,
  opcional = false,
  placeholder = '24 99999 9999',
}: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label}
        {opcional ? (
          <span className="font-normal text-muted-foreground"> (opcional)</span>
        ) : null}
      </label>
      <div
        className={`flex h-11 w-full items-center overflow-hidden rounded-xl border bg-surface-subtle transition focus-within:ring-2 ${
          erro
            ? 'border-destructive focus-within:border-destructive focus-within:ring-destructive/30'
            : 'border-input focus-within:border-brand-gold/60 focus-within:ring-ring/30'
        }`}
      >
        <div
          className="flex h-full shrink-0 items-center gap-1.5 border-r border-input px-2.5"
          title="Brasil (+55)"
        >
          <svg
            viewBox="0 0 24 16"
            className="h-3.5 w-5 rounded-[2px]"
            role="img"
            aria-label="Bandeira do Brasil"
          >
            <rect width="24" height="16" fill="#009B3A" />
            <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
            <circle cx="12" cy="8" r="3.4" fill="#002776" />
            <path
              d="M9 7.6c2-.7 4.2-.5 6 .5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
          </svg>
          <span className="text-[10px] text-muted-foreground" aria-hidden="true">
            ▾
          </span>
        </div>
        <span className="select-none pl-2.5 text-sm font-medium text-muted-foreground">+55</span>
        <input
          id={id}
          name={id}
          type="tel"
          inputMode="tel"
          value={valor}
          onChange={(event) => onChange(formatarCelularInput(event.target.value))}
          placeholder={placeholder}
          autoComplete="tel-national"
          aria-invalid={Boolean(erro)}
          aria-describedby={[ajuda ? `${id}-ajuda` : null, erro ? `${id}-erro` : null]
            .filter(Boolean)
            .join(' ') || undefined}
          className="h-full w-full bg-transparent pr-3 pl-1.5 text-sm text-foreground outline-none placeholder:text-text-subtle"
        />
      </div>
      {ajuda ? (
        <p id={`${id}-ajuda`} className="text-xs leading-relaxed text-muted-foreground">
          {ajuda}
        </p>
      ) : null}
      {erro ? (
        <p id={`${id}-erro`} role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      ) : null}
    </div>
  )
}
