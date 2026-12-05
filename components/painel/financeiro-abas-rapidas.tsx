'use client'

import {
  SUBMENU_FINANCEIRO,
  type AbaGestaoFinanceiro,
} from '@/components/painel/casca-admin'
import { cn } from '@/lib/utils'
import { abaExigeGestaoEquipe } from '@/utils/planos-assinatura'

export const ABAS_FINANCEIRO_RAPIDAS: AbaGestaoFinanceiro[] = [
  'caixa-do-dia',
  'semana',
  'acerto-equipe',
  'contas',
  'fechamento-mes',
]

export function FinanceiroAbasRapidas({
  ativa,
  onAba,
  gestaoEquipeComissao = true,
  onRecursoBloqueado,
}: {
  ativa: AbaGestaoFinanceiro
  onAba?: (aba: AbaGestaoFinanceiro) => void
  gestaoEquipeComissao?: boolean
  onRecursoBloqueado?: () => void
}) {
  return (
    <div
      role="tablist"
      aria-label="Seções financeiras"
      className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-surface-subtle p-1"
    >
      {ABAS_FINANCEIRO_RAPIDAS.map((id) => {
        const rotulo = SUBMENU_FINANCEIRO.find((item) => item.id === id)?.rotulo ?? id
        const selecionada = id === ativa
        const bloqueada = !gestaoEquipeComissao && abaExigeGestaoEquipe(id)
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={selecionada}
            title={bloqueada ? 'Disponível a partir do plano Essencial' : undefined}
            onClick={() => {
              if (bloqueada) {
                onRecursoBloqueado?.()
                return
              }
              onAba?.(id)
            }}
            className={cn(
              'shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selecionada
                ? 'bg-card text-foreground shadow-sm'
                : bloqueada
                  ? 'text-muted-foreground/55'
                  : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {rotulo}
          </button>
        )
      })}
    </div>
  )
}
