import { ETAPAS_CONFIGURACAO_INICIAL, type EtapaConfiguracaoInicial } from '@/models/configuracao-inicial'

export function ProgressoConfiguracaoInicial({ etapaAtiva }: { etapaAtiva: EtapaConfiguracaoInicial }) {
  return (
    <nav aria-label="Progresso da configuração inicial" className="w-full">
      <ol className="grid grid-cols-4 gap-2 sm:gap-4">
        {ETAPAS_CONFIGURACAO_INICIAL.map((etapa) => {
          const ativa = etapa.id === etapaAtiva
          const concluida = etapa.id < etapaAtiva
          return (
            <li key={etapa.id} className="min-w-0" aria-current={ativa ? 'step' : undefined}>
              <div
                className={`h-1 rounded-full ${
                  ativa || concluida ? 'bg-brand-gold' : 'bg-border'
                }`}
              />
              <p
                className={`mt-2 truncate text-center text-[11px] leading-tight sm:text-xs ${
                  ativa
                    ? 'font-semibold text-foreground'
                    : concluida
                      ? 'font-medium text-foreground'
                      : 'text-muted-foreground'
                }`}
              >
                {etapa.id}. {etapa.rotulo}
              </p>
              <span className="sr-only">
                {concluida ? 'concluída' : ativa ? 'etapa atual' : 'pendente'}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
