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
  let sessao = null as Awaited<ReturnType<typeof obterSessaoPlataforma>>
  try {
    sessao = configurada ? await obterSessaoPlataforma() : null
  } catch (erro) {
    console.error('[plataforma] Falha ao ler sessão:', erro)
    sessao = null
  }

  let barbeariasIniciais: Awaited<ReturnType<typeof listarBarbeariasPlataforma>> = []
  let auditoriaInicial: Awaited<ReturnType<typeof listarAuditoriaPlataformaServico>> = []
  let solicitacoesIniciais: Awaited<ReturnType<typeof listarSolicitacoesCadastroPlataforma>> = []

  if (sessao) {
    try {
      ;[barbeariasIniciais, auditoriaInicial, solicitacoesIniciais] = await Promise.all([
        listarBarbeariasPlataforma(),
        listarAuditoriaPlataformaServico(50),
        listarSolicitacoesCadastroPlataforma(50),
      ])
    } catch (erro) {
      console.error('[plataforma] Falha ao carregar dados iniciais:', erro)
    }
  }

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
