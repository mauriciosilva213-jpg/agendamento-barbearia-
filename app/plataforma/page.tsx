import { PainelPlataforma } from '@/components/painel-plataforma'
import { obterSessaoPlataforma, plataformaConfigurada } from '@/lib/sessao-plataforma'
import { listarSolicitacoesCadastroPlataforma } from '@/services/cadastro'
import {
  listarAuditoriaPlataformaServico,
  listarBarbeariasPlataforma,
} from '@/services/onboarding'

export const dynamic = 'force-dynamic'

export default async function PaginaPlataforma() {
  const configurada = plataformaConfigurada()
  const sessao = configurada ? await obterSessaoPlataforma() : null

  const [barbeariasIniciais, auditoriaInicial, solicitacoesIniciais] = sessao
    ? await Promise.all([
        listarBarbeariasPlataforma(),
        listarAuditoriaPlataformaServico(50),
        listarSolicitacoesCadastroPlataforma(50),
      ])
    : [[], [], []]

  return (
    <PainelPlataforma
      configuradaInicial={configurada}
      atorInicial={sessao?.ator ?? null}
      barbeariasIniciais={barbeariasIniciais}
      auditoriaInicial={auditoriaInicial}
      solicitacoesIniciais={solicitacoesIniciais}
    />
  )
}
