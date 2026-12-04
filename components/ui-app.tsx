import { cn } from '@/lib/utils'

export const classeCampo =
  'h-10 w-full rounded-lg border border-input bg-surface-subtle px-3 text-sm text-foreground placeholder:text-text-subtle outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35'

export function Pagina({
  titulo,
  descricao,
  children,
  larga = false,
}: {
  titulo: string
  descricao?: string
  children: React.ReactNode
  larga?: boolean
}) {
  return (
    <main className={cn('mx-auto flex flex-col gap-6 px-4 py-6', larga ? 'max-w-3xl' : 'max-w-lg')}>
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">{titulo}</h1>
        {descricao ? <p className="text-sm text-muted-foreground">{descricao}</p> : null}
      </div>
      {children}
    </main>
  )
}

export function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      {children}
    </p>
  )
}

export function Opcao({
  selecionada,
  titulo,
  detalhe,
  onClick,
}: {
  selecionada?: boolean
  titulo: string
  detalhe: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-xl border px-4 py-3 text-left transition',
        selecionada
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card hover:border-primary/50 hover:bg-muted',
      )}
      aria-pressed={selecionada}
    >
      <span className="font-heading block font-semibold">{titulo}</span>
      <span
        className={cn(
          'mt-1 block text-sm',
          selecionada ? 'text-primary-foreground/85' : 'text-muted-foreground',
        )}
      >
        {detalhe}
      </span>
    </button>
  )
}
