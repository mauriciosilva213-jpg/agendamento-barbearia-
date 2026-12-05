'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import {
  concluirConfiguracaoInicial,
  obterConfiguracaoInicial,
  sairAdmin,
  salvarEtapaLocalEquipeConfiguracaoInicial,
  salvarEtapaNegocioConfiguracaoInicial,
  salvarEtapaServicosHorariosConfiguracaoInicial,
} from '@/app/acoes'
import { EtapaLocalEquipeConfiguracaoInicial } from '@/components/configuracao-inicial/etapa-local-equipe'
import { EtapaNegocioConfiguracaoInicial } from '@/components/configuracao-inicial/etapa-negocio'
import { EtapaRevisaoConfiguracaoInicial } from '@/components/configuracao-inicial/etapa-revisao'
import { EtapaServicosHorariosConfiguracaoInicial } from '@/components/configuracao-inicial/etapa-servicos-horarios'
import { ProgressoConfiguracaoInicial } from '@/components/configuracao-inicial/progresso'
import type {
  ConfiguracaoInicial,
  DadosEtapaLocalEquipe,
  DadosEtapaNegocio,
  DadosEtapaServicosHorarios,
  EtapaConfiguracaoInicial,
} from '@/models/configuracao-inicial'
import type { BarbeariaPublica, UsuarioAdminPublico } from '@/models/tipos'

type Props = {
  barbearia: BarbeariaPublica
  inicial: ConfiguracaoInicial | null
  usuario?: UsuarioAdminPublico | null
  telefoneSugestao?: string
  onConcluida?: (salva?: ConfiguracaoInicial) => void
}

export function ConfiguracaoInicialWizard({
  barbearia,
  inicial,
  usuario = null,
  telefoneSugestao = '',
  onConcluida,
}: Props) {
  const router = useRouter()
  const [etapa, setEtapa] = useState<EtapaConfiguracaoInicial>(
    inicial?.concluida ? 4 : ((inicial?.etapaAtual ?? 1) as EtapaConfiguracaoInicial),
  )
  const [config, setConfig] = useState<ConfiguracaoInicial | null>(inicial)
  const [enviando, setEnviando] = useState(false)
  const [editandoDaRevisao, setEditandoDaRevisao] = useState(false)

  function voltarPara(destino: EtapaConfiguracaoInicial) {
    if (editandoDaRevisao) {
      setEditandoDaRevisao(false)
      setEtapa(4)
      return
    }
    setEtapa(destino)
  }

  function aposSalvar(valor: ConfiguracaoInicial, proxima: EtapaConfiguracaoInicial) {
    setConfig(valor)
    if (editandoDaRevisao) {
      setEditandoDaRevisao(false)
      setEtapa(4)
      return
    }
    setEtapa(proxima)
  }

  function editarEtapa(destino: 1 | 2 | 3) {
    setEditandoDaRevisao(true)
    setEtapa(destino)
  }

  async function aoSair() {
    await sairAdmin(barbearia.slug)
    router.push('/entrar')
    router.refresh()
  }

  async function aoContinuarNegocio(dados: DadosEtapaNegocio) {
    setEnviando(true)
    try {
      const resultado = await salvarEtapaNegocioConfiguracaoInicial(dados, barbearia.slug)
      if (!resultado.ok) {
        throw new Error(resultado.mensagem)
      }
      aposSalvar(resultado.valor, 2)
    } finally {
      setEnviando(false)
    }
  }

  async function aoContinuarLocalEquipe(dados: DadosEtapaLocalEquipe) {
    setEnviando(true)
    try {
      const resultado = await salvarEtapaLocalEquipeConfiguracaoInicial(dados, barbearia.slug)
      if (!resultado.ok) {
        throw new Error(resultado.mensagem)
      }
      aposSalvar(resultado.valor, 3)
    } finally {
      setEnviando(false)
    }
  }

  async function aoContinuarServicosHorarios(dados: DadosEtapaServicosHorarios) {
    setEnviando(true)
    try {
      const resultado = await salvarEtapaServicosHorariosConfiguracaoInicial(dados, barbearia.slug)
      if (!resultado.ok) {
        throw new Error(resultado.mensagem)
      }
      aposSalvar(resultado.valor, 4)
      const atualizada = await obterConfiguracaoInicial(barbearia.slug)
      if (atualizada.ok) setConfig(atualizada.valor)
    } finally {
      setEnviando(false)
    }
  }

  async function aoCriarPainel() {
    setEnviando(true)
    try {
      const resultado = await concluirConfiguracaoInicial(barbearia.slug)
      if (!resultado.ok) {
        throw new Error(resultado.mensagem)
      }
      setConfig(resultado.valor)
    } finally {
      setEnviando(false)
    }
  }

  const nomeNegocio = config?.nomeNegocio?.trim() || barbearia.nome
  const nomeResponsavel = usuario?.nome?.trim() || 'Responsável pela conta'

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        <header className="flex flex-col gap-5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            <img
              src="/brand/barbergold-logo-horizontal.png"
              alt="BarberGold Gestão Inteligente"
              className="h-8 w-auto object-contain"
            />
            <h1 className="truncate text-center font-heading text-sm font-semibold tracking-tight text-foreground sm:text-base">
              Configuração inicial
            </h1>
            <button
              type="button"
              onClick={aoSair}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sair
            </button>
          </div>

          <ProgressoConfiguracaoInicial etapaAtiva={etapa} />
        </header>

        {etapa === 1 ? (
          <EtapaNegocioConfiguracaoInicial
            nomeSugestao={nomeNegocio}
            valoresIniciais={{
              tipoNegocio: config?.tipoNegocio ?? 'Barbearia',
              nomeNegocio: config?.nomeNegocio ?? '',
              tamanhoEquipe: config?.tamanhoEquipe ?? undefined,
              objetivos: config?.objetivos ?? [],
            }}
            enviando={enviando}
            onVoltar={editandoDaRevisao ? () => voltarPara(1) : undefined}
            onContinuar={aoContinuarNegocio}
          />
        ) : null}

        {etapa === 2 ? (
          <EtapaLocalEquipeConfiguracaoInicial
            nomeNegocio={nomeNegocio}
            nomeResponsavel={nomeResponsavel}
            whatsappSugestao={config?.whatsappClientes || telefoneSugestao}
            valoresIniciais={{
              whatsappClientes: config?.whatsappClientes ?? '',
              endereco: config?.endereco ?? '',
              donoAtende: config?.donoAtende ?? true,
              profissionais: config?.profissionais ?? [],
            }}
            enviando={enviando}
            onAlterarNegocio={() => setEtapa(1)}
            onVoltar={() => voltarPara(1)}
            onContinuar={aoContinuarLocalEquipe}
          />
        ) : null}

        {etapa === 3 ? (
          <EtapaServicosHorariosConfiguracaoInicial
            valoresIniciais={{
              servicos: config?.servicos ?? [],
              expediente: config?.expediente ?? undefined,
            }}
            enviando={enviando}
            onVoltar={() => voltarPara(2)}
            onContinuar={aoContinuarServicosHorarios}
          />
        ) : null}

        {etapa >= 4 ? (
          <EtapaRevisaoConfiguracaoInicial
            config={config}
            nomeResponsavel={nomeResponsavel}
            enviando={enviando}
            onEditar={editarEtapa}
            onVoltar={() => setEtapa(3)}
            onCriar={aoCriarPainel}
            onAbrirPainel={() => onConcluida?.(config ?? undefined)}
          />
        ) : null}
      </div>
    </div>
  )
}
