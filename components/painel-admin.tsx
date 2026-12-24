'use client'

import { Bot, ChevronLeft, Lock, MessageCircle, Send, TriangleAlert, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import {
  adminAutenticado,
  carregarAdmin,
  obterConfiguracaoInicial,
  concluirReserva,
  entrarAdmin,
  excluirProfissionalAdmin,
  reagendarAutomaticoAdmin,
  salvarEnderecoAdmin,
  salvarExpedienteAdmin,
  salvarProfissionalAdmin,
  salvarServicoAdmin,
  salvarTelefoneContatoAdmin,
  sairAdmin,
} from '@/app/acoes'
import { ConfiguracaoInicialWizard } from '@/components/configuracao-inicial'
import { avaliarAgendaOnline, useUrlPublica } from '@/components/painel/agenda-online'
import {
  CascaAdmin,
  PainelErroCarga,
  SUBMENU_FINANCEIRO,
  type AbaGestaoClientes,
  type AbaGestaoFinanceiro,
  type AlertaPainel,
  type AvisoPainel,
  type ResultadoBusca,
  type SecaoPainel,
} from '@/components/painel/casca-admin'
import { AgendaOnlinePainel } from '@/components/painel/agenda-online-painel'
import {
  EstadoCompartilharLink,
  InicioPainel,
  type AbaGestaoAgenda,
} from '@/components/painel/inicio-painel'
import { LembretesPainel } from '@/components/painel/lembretes-painel'
import { ListaEsperaPainel } from '@/components/painel/lista-espera-painel'
import { WhatsappPainel } from '@/components/painel/whatsapp-painel'
import { PacotesPainel } from '@/components/painel/pacotes-painel'
import { VouchersPainel } from '@/components/painel/vouchers-painel'
import { FidelidadePainel } from '@/components/painel/fidelidade-painel'
import { CuponsPainel } from '@/components/painel/cupons-painel'
import { PromocoesPainel } from '@/components/painel/promocoes-painel'
import { CampanhasPainel } from '@/components/painel/campanhas-painel'
import { AgendaPainel } from '@/components/painel/agenda-painel'
import { AssinaturaPainel } from '@/components/painel/assinatura-painel'
import { FormularioAgendamento } from '@/components/painel/formulario-agendamento'
import { acessoPainelBloqueadoPorTeste } from '@/utils/assinatura-teste'
import {
  podeAcessarSecao,
  secaoPadraoParaPapel,
} from '@/utils/permissoes-painel'
import {
  abaExigeGestaoEquipe,
  mensagemLimiteProfissionais,
  obterEntitlementsPlano,
  secaoExigeMarketingAvancado,
  type IdPlanoAssinatura,
} from '@/utils/planos-assinatura'
import { AniversariosClientes } from '@/components/painel/aniversarios-clientes'
import { AvaliacoesClientes } from '@/components/painel/avaliacoes-clientes'
import { AcertoEquipe } from '@/components/painel/acerto-equipe'
import { CaixaDoDia } from '@/components/painel/caixa-do-dia'
import { Comissionamento } from '@/components/painel/comissionamento'
import { ContasNegocio } from '@/components/painel/contas-negocio'
import { FechamentoMes } from '@/components/painel/fechamento-mes'
import { MetasEquipe } from '@/components/painel/metas-equipe'
import { ResultadoNegocio } from '@/components/painel/resultado-negocio'
import { MovimentacaoNegocio } from '@/components/painel/movimentacao-negocio'
import { SaldosClientes } from '@/components/painel/saldos-clientes'
import { SaldosNegocio } from '@/components/painel/saldos-negocio'
import { SemanaNegocio } from '@/components/painel/semana-negocio'
import { AjudaPainel } from '@/components/painel/ajuda-painel'
import { EquipePainel } from '@/components/painel/equipe-painel'
import { EstoquePainel } from '@/components/painel/estoque-painel'
import { RelatoriosPainel } from '@/components/painel/relatorios-painel'
import { NotasFiscaisPainel } from '@/components/painel/notas-fiscais-painel'
import { TerminalAtendimento } from '@/components/painel/terminal-atendimento'
import { MeuNegocioPainel } from '@/components/painel/meu-negocio-painel'
import { ListagemClientes } from '@/components/painel/listagem-clientes'
import { RetornosClientes } from '@/components/painel/retornos-clientes'
import { SumidosClientes } from '@/components/painel/sumidos-clientes'
import { Button } from '@/components/ui/button'
import { Aviso, classeCampo } from '@/components/ui-app'
import { ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import { BARBEARIA_PADRAO_PUBLICA, chaveStorageDaBarbearia, rotasDaBarbearia } from '@/lib/tenant'
import type { ConfiguracaoInicial } from '@/models/configuracao-inicial'
import type {
  AgendamentoDetalhado,
  BarbeariaPublica,
  Configuracao,
  Profissional,
  Servico,
  UsuarioAdminPublico,
} from '@/models/tipos'
import { dataHoraLocalAtual, formatarDataCurta, formatarPreco } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'
import {
  lerPoliticaMulta,
  POLITICA_MULTA_PADRAO,
  salvarPoliticaMulta,
  type PoliticaMultaCancelamento,
} from '@/utils/politica-multa'
import {
  construirHistoricoClientes,
  montarMensagemWhatsappRetorno,
  type ClienteHistorico,
} from '@/utils/clientes'

function montarResultadosBusca(agenda: AgendamentoDetalhado[], termoBruto: string): ResultadoBusca[] {
  const termo = termoBruto.trim().toLowerCase()
  if (termo.length < 2) return []
  const digitos = termo.replace(/\D/g, '')
  const agendamentos: ResultadoBusca[] = []

  for (const item of agenda) {
    const bate =
      item.clienteNome.toLowerCase().includes(termo) ||
      item.servicoNome.toLowerCase().includes(termo) ||
      item.profissionalNome.toLowerCase().includes(termo) ||
      (digitos.length > 0 && item.telefone.includes(digitos))
    if (!bate) continue
    agendamentos.push({
      id: item.id,
      tipo: 'agendamento',
      titulo: item.clienteNome,
      detalhe: `${formatarDataCurta(item.data)} · ${item.horario} · ${item.servicoNome}`,
      termo: item.clienteNome,
    })
    if (agendamentos.length >= 5) break
  }

  const clientes: ResultadoBusca[] = []
  for (const cliente of construirHistoricoClientes(agenda, 7)) {
    const bate =
      cliente.nome.toLowerCase().includes(termo) ||
      (digitos.length > 0 && cliente.telefone.includes(digitos))
    if (!bate) continue
    clientes.push({
      id: cliente.telefone,
      tipo: 'cliente',
      titulo: cliente.nome,
      detalhe: formatarTelefone(cliente.telefone),
      termo: cliente.nome,
    })
    if (clientes.length >= 5) break
  }

  return [...agendamentos, ...clientes]
}

function montarAvisosConta(entrada: {
  disponibilidade: ReturnType<typeof avaliarAgendaOnline> | null
  telefone: string
  endereco: string
}): AvisoPainel[] {
  const lista: AvisoPainel[] = []
  if (entrada.disponibilidade && !entrada.disponibilidade.disponivel) {
    lista.push({
      id: 'agenda-indisponivel',
      titulo: 'Agenda online indisponível',
      descricao: entrada.disponibilidade.motivos.join(' '),
    })
  }
  if (!entrada.telefone.trim()) {
    lista.push({
      id: 'sem-telefone',
      titulo: 'Telefone de contato vazio',
      descricao: 'A página pública ainda não tem um telefone de contato.',
    })
  }
  if (!entrada.endereco.trim()) {
    lista.push({
      id: 'sem-endereco',
      titulo: 'Endereço vazio',
      descricao: 'A página de agendamento ainda não mostra um endereço.',
    })
  }
  return lista
}

export function PainelAdmin({
  barbearia = BARBEARIA_PADRAO_PUBLICA,
}: {
  barbearia?: BarbeariaPublica
}) {
  const [verificando, setVerificando] = useState(true)
  const [entrou, setEntrou] = useState(false)
  const [usuario, setUsuario] = useState<UsuarioAdminPublico | null>(null)
  const [configInicial, setConfigInicial] = useState<ConfiguracaoInicial | null>(null)
  const [configInicialCarregada, setConfigInicialCarregada] = useState(false)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [secao, setSecao] = useState<SecaoPainel>('inicio')
  const [planoAssinaturaInicial, setPlanoAssinaturaInicial] = useState<IdPlanoAssinatura | null>(
    null,
  )
  const [abaClientes, setAbaClientes] = useState<AbaGestaoClientes>('listagem')
  const [abaFinanceiro, setAbaFinanceiro] = useState<AbaGestaoFinanceiro>('caixa-do-dia')
  const [abaInicio, setAbaInicio] = useState<AbaGestaoAgenda>('desempenho')
  const [cargaOk, setCargaOk] = useState(false)
  const [configFalhou, setConfigFalhou] = useState(false)
  const [erroConfig, setErroConfig] = useState('')
  const [busca, setBusca] = useState('')
  const [filtroAgenda, setFiltroAgenda] = useState('')
  const [filtroClientes, setFiltroClientes] = useState('')
  const [avisosDispensados, setAvisosDispensados] = useState<string[]>([])
  const [agenda, setAgenda] = useState<AgendamentoDetalhado[]>([])
  const [servicos, setServicos] = useState<Servico[]>([])
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [expediente, setExpediente] = useState<Configuracao['expediente'] | null>(null)
  const [telefoneContato, setTelefoneContato] = useState('')
  const [endereco, setEndereco] = useState('')
  const [aviso, setAviso] = useState('')
  const [janelaMultaAberta, setJanelaMultaAberta] = useState(false)
  const [formularioAgendamentoAberto, setFormularioAgendamentoAberto] = useState(false)
  const [prefillAgendamento, setPrefillAgendamento] = useState<{
    data?: string
    horario?: string
    profissionalId?: string
  }>({})
  const [politicaMulta, setPoliticaMulta] =
    useState<PoliticaMultaCancelamento>(POLITICA_MULTA_PADRAO)
  const [assinaturaTick, setAssinaturaTick] = useState(0)
  const rotas = rotasDaBarbearia(barbearia.slug)
  const linkAgendar = useUrlPublica(rotas.agendar)
  const chaveAvisos = `barbergold-avisos-painel:${barbearia.id}`

  const disponibilidade = useMemo(
    () => (expediente ? avaliarAgendaOnline({ servicos, profissionais, expediente }) : null),
    [expediente, servicos, profissionais],
  )
  const configPendente = configInicialCarregada && cargaOk && !configFalhou && !configInicial?.concluida
  const bloqueadoPorAssinatura = useMemo(() => {
    if (!entrou || !configInicialCarregada) return false
    return acessoPainelBloqueadoPorTeste(barbearia.id, configInicial?.criadoEm ?? null)
  }, [assinaturaTick, barbearia.id, configInicial?.criadoEm, configInicialCarregada, entrou])
  const [entitlements, setEntitlements] = useState(() =>
    obterEntitlementsPlano(barbearia.id, null),
  )

  useEffect(() => {
    setEntitlements(obterEntitlementsPlano(barbearia.id, configInicial?.criadoEm ?? null))
  }, [assinaturaTick, barbearia.id, configInicial?.criadoEm])
  const avisos = useMemo(() => {
    const lista = montarAvisosConta({
      disponibilidade: cargaOk ? disponibilidade : null,
      telefone: cargaOk ? telefoneContato : 'preenchido',
      endereco: cargaOk ? endereco : 'preenchido',
    })
    return lista.filter((avisoItem) => !avisosDispensados.includes(avisoItem.id))
  }, [avisosDispensados, cargaOk, disponibilidade, endereco, telefoneContato])
  const resultadosBusca = useMemo(() => montarResultadosBusca(agenda, busca), [agenda, busca])
  const alertas = useMemo(() => {
    const lista: AlertaPainel[] = []
    if (erro && cargaOk) lista.push({ id: 'erro', tom: 'erro', texto: erro })
    if (erroConfig) lista.push({ id: 'erro-config', tom: 'erro', texto: erroConfig })
    if (aviso) lista.push({ id: 'aviso', tom: 'ok', texto: aviso })
    return lista
  }, [aviso, erro, erroConfig])

  useEffect(() => {
    setPoliticaMulta(lerPoliticaMulta(barbearia.id))
    try {
      const salvo = sessionStorage.getItem(chaveAvisos)
      if (!salvo) {
        setAvisosDispensados([])
        return
      }
      const lista = JSON.parse(salvo) as unknown
      if (Array.isArray(lista) && lista.every((item) => typeof item === 'string')) {
        setAvisosDispensados(lista)
      }
    } catch {
      setAvisosDispensados([])
    }
  }, [barbearia.id, chaveAvisos])

  useEffect(() => {
    if (!bloqueadoPorAssinatura) return
    if (secao !== 'assinatura' && secao !== 'ajuda') setSecao('assinatura')
  }, [bloqueadoPorAssinatura, secao])

  useEffect(() => {
    if (!usuario) return
    if (!podeAcessarSecao(usuario.papel, secao)) {
      setSecao(secaoPadraoParaPapel(usuario.papel))
    }
  }, [secao, usuario])

  useEffect(() => {
    if (entitlements.gestaoEquipeComissao) return
    if (secao === 'financeiro' && abaExigeGestaoEquipe(abaFinanceiro)) {
      setAbaFinanceiro('caixa-do-dia')
    }
  }, [abaFinanceiro, entitlements.gestaoEquipeComissao, secao])

  useEffect(() => {
    if (secao === 'estoque' && !entitlements.estoque) {
      setSecao('assinatura')
      return
    }
    if (secaoExigeMarketingAvancado(secao) && !entitlements.marketingAvancado) {
      setSecao('assinatura')
    }
  }, [entitlements.estoque, entitlements.marketingAvancado, secao])

  function dispensarAviso(id: string) {
    setAvisosDispensados((atual) => {
      if (atual.includes(id)) return atual
      const proxima = [...atual, id]
      try {
        sessionStorage.setItem(chaveAvisos, JSON.stringify(proxima))
      } catch {
        // ignora falha de armazenamento da sessão
      }
      return proxima
    })
  }

  function dispensarAlerta(id: string) {
    if (id === 'erro') setErro('')
    if (id === 'erro-config') setErroConfig('')
    if (id === 'aviso') setAviso('')
  }

  async function carregar(): Promise<boolean> {
    const resultado = await carregarAdmin(barbearia.slug)
    if (!resultado.ok) {
      const sessaoInvalida =
        resultado.mensagem === 'Sessão expirada. Entre novamente na administração.' ||
        resultado.mensagem === 'Barbearia não encontrada ou inativa.'
      if (sessaoInvalida) {
        setEntrou(false)
        setUsuario(null)
        setCargaOk(false)
      }
      setErro(resultado.mensagem)
      return false
    }
    setAgenda(resultado.valor.agenda)
    setServicos(resultado.valor.servicos)
    setProfissionais(resultado.valor.profissionais)
    setExpediente(resultado.valor.expediente)
    setTelefoneContato(resultado.valor.telefoneContato)
    setEndereco(resultado.valor.endereco)
    setUsuario(resultado.valor.usuario)
    setSecao((atual) =>
      podeAcessarSecao(resultado.valor.usuario.papel, atual)
        ? atual
        : secaoPadraoParaPapel(resultado.valor.usuario.papel),
    )
    setErro('')
    setCargaOk(true)
    return true
  }

  async function carregarConfiguracao() {
    const config = await obterConfiguracaoInicial(barbearia.slug)
    if (config.ok) {
      setConfigInicial(config.valor)
      setConfigFalhou(false)
      setErroConfig('')
      return config.valor
    }
    setConfigFalhou(true)
    setErroConfig(config.mensagem)
    return null
  }

  useEffect(() => {
    let cancelado = false
    adminAutenticado(barbearia.slug)
      .then(async (ativa) => {
        if (cancelado) return
        if (!ativa) {
          setConfigInicialCarregada(true)
          return
        }
        setEntrou(true)
        const carga = carregar()
        const config = await carregarConfiguracao()
        if (cancelado) return
        setConfigInicialCarregada(true)
        if (config && !config.concluida) setVerificando(false)
        await carga
      })
      .catch(() => {
        if (!cancelado) {
          setErro('Não foi possível verificar o acesso.')
          setConfigInicialCarregada(true)
        }
      })
      .finally(() => {
        if (!cancelado) setVerificando(false)
      })
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barbearia.slug])

  async function entrar(event: React.FormEvent) {
    event.preventDefault()
    const resultado = await entrarAdmin(email, senha, barbearia.slug)
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return
    }
    setEntrou(true)
    setSenha('')
    setErro('')
    setConfigInicialCarregada(false)
    const ok = await carregar()
    if (ok) await carregarConfiguracao()
    setConfigInicialCarregada(true)
  }

  async function sair() {
    await sairAdmin(barbearia.slug)
    window.location.assign('/para-barbearias')
  }

  async function tentarDeNovo() {
    setErro('')
    setErroConfig('')
    const ok = await carregar()
    if (ok) await carregarConfiguracao()
    setConfigInicialCarregada(true)
  }

  function escolherResultado(item: ResultadoBusca) {
    setBusca('')
    if (item.tipo === 'agendamento') {
      if (usuario && !podeAcessarSecao(usuario.papel, 'agenda')) {
        setErro('Seu acesso não inclui a agenda.')
        return
      }
      setFiltroAgenda(item.termo)
      setSecao('agenda')
      return
    }
    if (usuario && !podeAcessarSecao(usuario.papel, 'clientes')) {
      setErro('Seu acesso não inclui clientes.')
      return
    }
    setFiltroClientes(item.termo)
    setAbaClientes('listagem')
    setSecao('clientes')
  }

  if (verificando) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-4">
        <img
          src="/brand/barbergold-logo-horizontal.png"
          alt="BarberGold"
          className="h-9 w-auto object-contain"
        />
        <p role="status" className="text-sm text-muted-foreground">
          Verificando acesso…
        </p>
      </main>
    )
  }

  if (entrou && !configInicialCarregada) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-4">
        <img
          src="/brand/barbergold-logo-horizontal.png"
          alt="BarberGold"
          className="h-9 w-auto object-contain"
        />
        <p role="status" className="text-sm text-muted-foreground">
          Preparando sua conta…
        </p>
      </main>
    )
  }

  if (entrou && configInicialCarregada && !configFalhou && !configInicial?.concluida) {
    return (
      <ConfiguracaoInicialWizard
        barbearia={barbearia}
        inicial={configInicial}
        usuario={usuario}
        telefoneSugestao={telefoneContato}
        onConcluida={(salva) => {
          setConfigInicial((atual) =>
            salva ?? (atual ? { ...atual, concluida: true, etapaAtual: 4 } : atual),
          )
          void carregar()
        }}
      />
    )
  }

  if (!entrou) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-6 px-4 py-8">
        <img
          src="/brand/barbergold-logo-horizontal.png"
          alt="BarberGold"
          className="h-9 w-auto object-contain"
        />
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Administração · {barbearia.nome}
          </h1>
          <p className="text-sm text-muted-foreground">
            Acesso restrito. Informe seu e-mail e senha de administrador.
          </p>
        </div>
        <form className="flex flex-col gap-3" onSubmit={entrar}>
          <label className="flex flex-col gap-1 text-sm" htmlFor="admin-email">
            E-mail
            <input
              id="admin-email"
              className={classeCampo}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="admin-senha">
            Senha
            <input
              id="admin-senha"
              className={classeCampo}
              type="password"
              value={senha}
              onChange={(event) => setSenha(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {erro ? <Aviso>{erro}</Aviso> : null}
          <Button type="submit">Entrar</Button>
        </form>

        <Link
          href={rotas.inicio}
          className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition hover:border-primary/40 hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="font-heading block text-sm font-semibold text-foreground">
              Voltar à página principal
            </span>
            <span className="mt-0.5 block text-sm text-muted-foreground">
              Abre a vitrine pública de {barbearia.nome}.
            </span>
          </span>
        </Link>
      </main>
    )
  }

  const personalizacao = (
    <>
      <FormServico
        servicos={servicos}
        onSalvar={async (dados) => {
          const resultado = await salvarServicoAdmin(dados, barbearia.slug)
          if (!resultado.ok) {
            setErro(resultado.mensagem)
            setAviso('')
            return false
          }
          setErro('')
          setAviso('Serviço salvo.')
          await carregar()
          return true
        }}
      />
      <FormProfissional
        profissionais={profissionais}
        maxProfissionais={entitlements.maxProfissionais}
        planoNome={entitlements.planoNome}
        onUpgrade={() => setSecao('assinatura')}
        onSalvar={async (dados) => {
          const ehNovo = !dados.id
          if (
            ehNovo &&
            Number.isFinite(entitlements.maxProfissionais) &&
            profissionais.length >= entitlements.maxProfissionais
          ) {
            setErro(
              mensagemLimiteProfissionais(
                entitlements.maxProfissionais,
                entitlements.planoNome,
              ),
            )
            setAviso('')
            return false
          }
          const resultado = await salvarProfissionalAdmin(dados, barbearia.slug)
          if (!resultado.ok) {
            setErro(resultado.mensagem)
            setAviso('')
            return false
          }
          setErro('')
          setAviso('Profissional salvo.')
          await carregar()
          return true
        }}
        onExcluir={async (id) => {
          const resultado = await excluirProfissionalAdmin(id, barbearia.slug)
          if (!resultado.ok) {
            setErro(resultado.mensagem)
            setAviso('')
            return false
          }
          setErro('')
          setAviso('Profissional excluído.')
          await carregar()
          return true
        }}
      />
      <form
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
        onSubmit={async (event) => {
          event.preventDefault()
          const resultado = await salvarTelefoneContatoAdmin(telefoneContato, barbearia.slug)
          if (!resultado.ok) {
            setErro(resultado.mensagem)
            setAviso('')
            return
          }
          setErro('')
          setAviso('Telefone de contato atualizado.')
          await carregar()
        }}
      >
        <h2 className="font-heading text-base font-semibold">Telefone de contato</h2>
        <p className="text-xs text-muted-foreground">
          Número exibido na tela inicial. Apenas o administrador pode alterar este contato.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="admin-telefone">
            Telefone de contato
          </label>
          <input
            id="admin-telefone"
            className={`${classeCampo} flex-1`}
            type="tel"
            value={telefoneContato}
            onChange={(event) => setTelefoneContato(event.target.value)}
            placeholder="+55 24 99841-9361"
            required
          />
          <Button type="submit">Salvar contato</Button>
        </div>
      </form>
      <form
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
        onSubmit={async (event) => {
          event.preventDefault()
          const resultado = await salvarEnderecoAdmin(endereco, barbearia.slug)
          if (!resultado.ok) {
            setErro(resultado.mensagem)
            setAviso('')
            return
          }
          setErro('')
          setAviso('Endereço atualizado.')
          await carregar()
        }}
      >
        <h2 className="font-heading text-base font-semibold">Endereço</h2>
        <p className="text-xs text-muted-foreground">
          Localização exibida na tela de agendamento e usada no link do Google Maps.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="admin-endereco">
            Endereço
          </label>
          <input
            id="admin-endereco"
            className={`${classeCampo} flex-1`}
            type="text"
            value={endereco}
            onChange={(event) => setEndereco(event.target.value)}
            placeholder="Rua, número, bairro, cidade, estado, CEP"
            required
          />
          <Button type="submit">Salvar endereço</Button>
        </div>
        {endereco.trim() ? (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco.trim())}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-fit text-sm font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Testar no Google Maps
          </a>
        ) : null}
      </form>
    </>
  )

  const regras = expediente ? (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-base font-semibold">Expediente</h2>
        <FormExpediente
          expediente={expediente}
          onChange={setExpediente}
          onSalvar={async () => {
            const resultado = await salvarExpedienteAdmin(expediente, barbearia.slug)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              setAviso('')
              return
            }
            setErro('')
            setAviso('Expediente salvo.')
            await carregar()
          }}
        />
      </section>
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-heading text-base font-semibold">Multa de cancelamento</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {politicaMulta.ativa
            ? `Ativa: ${politicaMulta.percentual}% com menos de ${politicaMulta.horasAntecedencia}h de antecedência.`
            : 'Desativada. Nenhum aviso de cobrança é exibido ao cliente.'}
        </p>
        <Button type="button" variant="outline" className="mt-3" onClick={() => setJanelaMultaAberta(true)}>
          Editar multa
        </Button>
      </section>
    </div>
  ) : (
    <p className="text-sm text-muted-foreground">O expediente ainda não foi carregado.</p>
  )

  return (
    <CascaAdmin
      nomeNegocio={barbearia.nome}
      subtitulo={barbearia.subtitulo}
      secao={bloqueadoPorAssinatura && secao !== 'ajuda' ? 'assinatura' : secao}
      onSecao={(proxima) => {
        setPlanoAssinaturaInicial(null)
        if (bloqueadoPorAssinatura && proxima !== 'assinatura' && proxima !== 'ajuda') {
          setSecao('assinatura')
          setErro('Ative um plano e confirme o pagamento para liberar o painel.')
          return
        }
        if (usuario && !podeAcessarSecao(usuario.papel, proxima)) {
          setErro('Seu acesso não inclui esta área do painel.')
          return
        }
        setSecao(proxima)
        if (proxima === 'clientes') setAbaClientes('listagem')
        if (proxima === 'financeiro') setAbaFinanceiro('caixa-do-dia')
        setAviso('')
        setErro('')
      }}
      usuario={usuario}
      onSair={sair}
      avisos={avisos}
      onDispensarAviso={dispensarAviso}
      alertas={alertas}
      onDispensarAlerta={dispensarAlerta}
      busca={busca}
      onBusca={setBusca}
      resultados={resultadosBusca}
      onEscolherResultado={escolherResultado}
      expediente={expediente}
      abaClientes={abaClientes}
      onAbaClientes={setAbaClientes}
      abaFinanceiro={abaFinanceiro}
      onAbaFinanceiro={setAbaFinanceiro}
      titulo={
        secao === 'ajuda'
          ? 'Ajuda'
          : bloqueadoPorAssinatura
            ? 'Assinatura'
            : secao === 'clientes'
              ? 'Clientes'
              : secao === 'financeiro'
                ? 'Financeiro'
                : undefined
      }
      carregando={!configInicialCarregada}
      linkAgendar={linkAgendar}
      bloqueadoPorAssinatura={bloqueadoPorAssinatura}
      gestaoEquipeComissao={entitlements.gestaoEquipeComissao}
      estoqueLiberado={entitlements.estoque}
      marketingAvancado={entitlements.marketingAvancado}
      onRecursoPlanoBloqueado={() => {
        setSecao('assinatura')
        setAviso('Esse recurso pede um plano superior. Veja Gold Pro ou Gold Premium e faça upgrade.')
      }}
      barbeariaId={barbearia.id}
      telefoneContato={telefoneContato}
    >
      {janelaMultaAberta ? (
        <JanelaPoliticaMulta
          politicaInicial={politicaMulta}
          onFechar={() => setJanelaMultaAberta(false)}
          onSalvar={(nova) => {
            salvarPoliticaMulta(nova, barbearia.id)
            setPoliticaMulta(nova)
            setJanelaMultaAberta(false)
            setAviso(
              nova.ativa
                ? `Multa de cancelamento ativada (${nova.percentual}% com menos de ${nova.horasAntecedencia}h de antecedência).`
                : 'Multa de cancelamento desativada.',
            )
          }}
        />
      ) : null}

      <FormularioAgendamento
        aberto={formularioAgendamentoAberto}
        onFechar={() => setFormularioAgendamentoAberto(false)}
        onSalvo={async () => {
          setAviso('Agendamento cadastrado.')
          setErro('')
          await carregar()
        }}
        onContaFechada={() => {
          setAviso('Conta fechada: atendimento concluído e valor no caixa do dia.')
          setSecao('financeiro')
          setAbaFinanceiro('caixa-do-dia')
        }}
        agenda={agenda}
        profissionais={profissionais}
        servicos={servicos}
        barbeariaId={barbearia.id}
        barbeariaSlug={barbearia.slug}
        dataInicial={prefillAgendamento.data}
        horarioInicial={prefillAgendamento.horario}
        profissionalIdInicial={prefillAgendamento.profissionalId}
      />

      {!cargaOk ? (
        <PainelErroCarga
          mensagem={erro || 'Não foi possível carregar os dados da conta.'}
          onTentar={() => {
            void tentarDeNovo()
          }}
        />
      ) : secao === 'ajuda' ? (
        <AjudaPainel />
      ) : bloqueadoPorAssinatura || secao === 'assinatura' ? (
        <AssinaturaPainel
          barbeariaId={barbearia.id}
          planoInicial={planoAssinaturaInicial}
          dataCadastro={configInicial?.criadoEm ?? null}
          quantidadeProfissionais={profissionais.length}
          bloqueadoPorTeste={bloqueadoPorAssinatura}
          onPagamentoConfirmado={() => {
            setAssinaturaTick((atual) => atual + 1)
            setErro('')
            setAviso('Pagamento confirmado. Painel liberado.')
            setSecao('inicio')
          }}
        />
      ) : secao === 'inicio' && expediente ? (
        <InicioPainel
          agenda={agenda}
          servicos={servicos}
          profissionais={profissionais}
          expediente={expediente}
          rotas={rotas}
          configInicial={configInicial}
          mostrarProximosPassos={configPendente}
          onContinuarConfiguracao={() => undefined}
          aba={abaInicio}
          onAba={setAbaInicio}
          onAbrirAgenda={() => setSecao('agenda')}
          onIrPara={(destino) => {
            if (destino === 'caixa-do-dia' || destino === 'metas' || destino === 'comissionamento') {
              if (
                (destino === 'metas' || destino === 'comissionamento') &&
                !entitlements.gestaoEquipeComissao
              ) {
                setSecao('assinatura')
                setAviso(
                  'Gestão de equipe e comissão entram a partir do plano Gold Pro.',
                )
                return
              }
              setSecao('financeiro')
              setAbaFinanceiro(
                destino === 'caixa-do-dia'
                  ? 'caixa-do-dia'
                  : destino === 'metas'
                    ? 'metas'
                    : 'comissionamento',
              )
              return
            }
            setSecao(destino)
            if (destino === 'clientes') setAbaClientes('listagem')
            if (destino === 'financeiro') setAbaFinanceiro('caixa-do-dia')
          }}
          nomeUsuario={usuario?.nome ?? ''}
          nomeNegocio={barbearia.nome}
          barbeariaId={barbearia.id}
          personalizacao={personalizacao}
          regras={regras}
        />
      ) : secao === 'terminal' ? (
        <TerminalAtendimento
          agenda={agenda}
          servicos={servicos}
          profissionais={profissionais}
          barbeariaId={barbearia.id}
          barbeariaSlug={barbearia.slug}
          onAtualizarAgenda={async () => {
            await carregar()
          }}
        />
      ) : secao === 'agenda' ? (
        <AgendaPainel
          agenda={agenda}
          profissionais={profissionais}
          expediente={expediente}
          buscaInicial={filtroAgenda}
          linkAgendamento={linkAgendar}
          barbeariaId={barbearia.id}
          barbeariaSlug={barbearia.slug}
          nomeNegocio={barbearia.nome}
          onNovo={(contexto) => {
            setPrefillAgendamento(contexto ?? {})
            setFormularioAgendamentoAberto(true)
          }}
          onConcluir={async (id) => {
            const resultado = await concluirReserva(id, barbearia.slug)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              return
            }
            setErro('')
            await carregar()
          }}
        />
      ) : secao === 'whatsapp' ? (
        <WhatsappPainel
          agenda={agenda}
          nomeBarbearia={barbearia.nome}
          barbeariaId={barbearia.id}
          barbeariaSlug={barbearia.slug}
          onAbrirLembretes={() => setSecao('lembretes')}
          onAtualizarAgenda={async () => {
            await carregar()
          }}
        />
      ) : secao === 'instagram' ? (
        entitlements.marketingAvancado ? (
          <InstagramPainel onAbrirAssinatura={() => setSecao('assinatura')} />
        ) : (
          <RecursoPlanoBloqueado
            titulo="Instagram no Gold Premium"
            mensagem="Conexão com Instagram e integrações avançadas entram a partir do Gold Premium (R$ 99,90)."
            onVerPlanos={() => setSecao('assinatura')}
          />
        )
      ) : secao === 'clientes' ? (
        <GestaoClientesPainel
          aba={abaClientes}
          agenda={agenda}
          barbearia={barbearia}
          profissionais={profissionais}
          buscaInicial={filtroClientes}
          onAtualizarAgenda={carregar}
        />
      ) : secao === 'financeiro' ? (
        <GestaoFinanceiroPainel
          barbeariaSlug={barbearia.slug}
          aba={abaFinanceiro}
          onAba={setAbaFinanceiro}
          agenda={agenda}
          servicos={servicos}
          profissionais={profissionais}
          barbeariaId={barbearia.id}
          nomeBarbearia={barbearia.nome}
          endereco={endereco}
          assinaturaPaga={entitlements.pago}
          notasFiscais={entitlements.notasFiscais}
          gestaoEquipeComissao={entitlements.gestaoEquipeComissao}
          onAbrirAssinatura={() => setSecao('assinatura')}
        />
      ) : secao === 'agenda-online' && expediente ? (
        <AgendaOnlinePainel
          agenda={agenda}
          servicos={servicos}
          profissionais={profissionais}
          expediente={expediente}
          rotas={rotas}
          barbeariaId={barbearia.id}
          barbeariaSlug={barbearia.slug}
          nomeNegocio={barbearia.nome}
          personalizacao={personalizacao}
          regras={regras}
        />
      ) : secao === 'lista-espera' ? (
        <ListaEsperaPainel barbeariaSlug={barbearia.slug} barbeariaNome={barbearia.nome} />
      ) : secao === 'lembretes' ? (
        <LembretesPainel
          agenda={agenda}
          nomeBarbearia={barbearia.nome}
          barbeariaId={barbearia.id}
        />
      ) : secao === 'pacotes' ||
        secao === 'vouchers' ||
        secao === 'fidelidade' ||
        secao === 'cupons' ||
        secao === 'promocoes' ||
        secao === 'campanhas' ? (
        !entitlements.marketingAvancado ? (
          <RecursoPlanoBloqueado
            titulo="Marketing no Gold Premium"
            mensagem="Pacotes, vale-presentes, cupons, promoções, campanhas e fidelidade entram a partir do Gold Premium (R$ 99,90)."
            onVerPlanos={() => setSecao('assinatura')}
          />
        ) : secao === 'pacotes' ? (
          <PacotesPainel barbeariaId={barbearia.id} />
        ) : secao === 'vouchers' ? (
          <VouchersPainel
            barbeariaId={barbearia.id}
            servicos={servicos}
            profissionais={profissionais}
            agenda={agenda}
            nomeBarbearia={barbearia.nome}
            nomeUsuario={usuario?.nome ?? ''}
            telefoneContato={telefoneContato}
            linkPublico={linkAgendar}
          />
        ) : secao === 'fidelidade' ? (
          <FidelidadePainel barbeariaId={barbearia.id} agenda={agenda} />
        ) : secao === 'cupons' ? (
          <CuponsPainel barbeariaId={barbearia.id} servicos={servicos} />
        ) : secao === 'promocoes' ? (
          <PromocoesPainel barbeariaId={barbearia.id} servicos={servicos} />
        ) : (
          <CampanhasPainel
            barbeariaId={barbearia.id}
            agenda={agenda}
            onAbrirAgendaOnline={() => setSecao('agenda-online')}
            onAbrirWhatsApp={() => setSecao('whatsapp')}
          />
        )
      ) : secao === 'servicos' ? (
        <FormServico
          servicos={servicos}
          onSalvar={async (dados) => {
            const resultado = await salvarServicoAdmin(dados, barbearia.slug)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              setAviso('')
              return false
            }
            setErro('')
            setAviso('Serviço salvo.')
            await carregar()
            return true
          }}
        />
      ) : secao === 'equipe' ? (
        <EquipePainel
          barbeariaId={barbearia.id}
          barbeariaSlug={barbearia.slug}
          profissionais={profissionais}
          maxProfissionais={entitlements.maxProfissionais}
          planoNome={entitlements.planoNome}
          onUpgrade={() => setSecao('assinatura')}
          onOrganizarAgenda={() => setSecao('agenda')}
          onSalvar={async (dados) => {
            const ehNovo = !dados.id
            if (
              ehNovo &&
              Number.isFinite(entitlements.maxProfissionais) &&
              profissionais.length >= entitlements.maxProfissionais
            ) {
              setErro(
                mensagemLimiteProfissionais(
                  entitlements.maxProfissionais,
                  entitlements.planoNome,
                ),
              )
              setAviso('')
              return false
            }
            const resultado = await salvarProfissionalAdmin(dados, barbearia.slug)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              setAviso('')
              return false
            }
            setErro('')
            setAviso('Profissional salvo.')
            await carregar()
            return true
          }}
          onExcluir={async (id) => {
            const resultado = await excluirProfissionalAdmin(id, barbearia.slug)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              setAviso('')
              return false
            }
            setErro('')
            setAviso('Profissional excluído.')
            await carregar()
            return true
          }}
        />
      ) : secao === 'expediente' ? (
        regras
      ) : secao === 'meu-negocio' ? (
        <MeuNegocioPainel
          barbeariaId={barbearia.id}
          maxUnidades={entitlements.maxUnidades}
          novaUnidadeLiberada={entitlements.maxUnidades > 1}
          onMudarPlano={() => {
            setPlanoAssinaturaInicial('profissional')
            setErro('')
            setAviso('Uma segunda unidade entra no Gold Premium, que inclui até 2 unidades.')
            setSecao('assinatura')
          }}
          nomeNegocio={barbearia.nome}
          linkAgendar={linkAgendar}
          telefoneContato={telefoneContato}
          endereco={endereco}
          onTelefoneChange={setTelefoneContato}
          onEnderecoChange={setEndereco}
          temServicoAtivo={servicos.some((item) => item.ativo)}
          onSalvarTelefone={async (telefoneInformado) => {
            const telefone = telefoneInformado ?? telefoneContato
            const resultado = await salvarTelefoneContatoAdmin(telefone, barbearia.slug)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              setAviso('')
              return
            }
            setTelefoneContato(telefone)
            setErro('')
            setAviso('Telefone de contato atualizado.')
            await carregar()
          }}
          onSalvarEndereco={async (enderecoInformado) => {
            const enderecoSalvo = enderecoInformado ?? endereco
            const resultado = await salvarEnderecoAdmin(enderecoSalvo, barbearia.slug)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              setAviso('')
              return
            }
            setEndereco(enderecoSalvo)
            setErro('')
            setAviso('Endereço atualizado.')
            await carregar()
          }}
          conteudoFuncionamento={
            expediente ? (
              <FormExpediente
                expediente={expediente}
                onChange={setExpediente}
                onSalvar={async () => {
                  const resultado = await salvarExpedienteAdmin(expediente, barbearia.slug)
                  if (!resultado.ok) {
                    setErro(resultado.mensagem)
                    setAviso('')
                    return
                  }
                  setErro('')
                  setAviso('Expediente salvo.')
                  await carregar()
                }}
              />
            ) : (
              <p className="text-sm text-muted-foreground">O expediente ainda não foi carregado.</p>
            )
          }
        />
      ) : secao === 'estoque' ? (
        entitlements.estoque ? (
          <EstoquePainel barbeariaId={barbearia.id} profissionais={profissionais} />
        ) : (
          <RecursoPlanoBloqueado
            titulo="Estoque no Gold Pro"
            mensagem="Cadastro, venda de produtos e baixa automática entram a partir do Gold Pro (R$ 79,90)."
            onVerPlanos={() => setSecao('assinatura')}
          />
        )
      ) : secao === 'relatorios' ? (
        <RelatoriosPainel
          agenda={agenda}
          profissionais={profissionais}
          servicos={servicos}
          barbeariaId={barbearia.id}
          onAbrirFinanceiro={() => {
            setSecao('financeiro')
            setAbaFinanceiro('resultado-negocio')
          }}
        />
      ) : secao === 'integracoes' && !entitlements.marketingAvancado ? (
        <RecursoPlanoBloqueado
          titulo="Integrações no Gold Premium"
          mensagem="Configurações e integrações avançadas entram a partir do Gold Premium (R$ 99,90)."
          onVerPlanos={() => setSecao('assinatura')}
        />
      ) : [
          'salao-parceiro',
          'auditoria-agenda',
          'integracoes',
        ].includes(secao) ? (
        <SecaoEmPreparacao rotulo={ROTULO_SECAO_EXTRA[secao] ?? 'Esta seção'} />
      ) : (
        <p className="text-sm text-muted-foreground">Carregando os dados desta seção…</p>
      )}
    </CascaAdmin>
  )
}

const ROTULO_SECAO_EXTRA: Partial<Record<SecaoPainel, string>> = {
  'salao-parceiro': 'Salão-parceiro',
  'auditoria-agenda': 'Auditoria da agenda',
  integracoes: 'Integrações',
}

function SecaoEmPreparacao({ rotulo }: { rotulo: string }) {
  return (
    <section className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
      <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">{rotulo}</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Esta seção ainda está em preparação nesta conta.
      </p>
    </section>
  )
}

function IconeInstagram({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

function InstagramPainel({ onAbrirAssinatura }: { onAbrirAssinatura?: () => void }) {
  return (
    <section className="flex flex-col gap-3" aria-label="Instagram">
      <article className="rounded-xl border border-brand-gold/30 bg-brand-gold/10 p-4">
        <div className="flex gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-bold tracking-tight text-foreground">
              O Instagram está em fase de teste no BarberGold
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Por enquanto, só conecta com a conta liberada pelo suporte. Para liberar uma conta, fale com o
              suporte e mande o @ dela.
            </p>
          </div>
        </div>
      </article>

      <article className="flex flex-col gap-3 rounded-xl border border-brand-gold/40 bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
          <p className="text-sm font-medium leading-relaxed text-foreground">
            O Instagram entra no Gold Premium, junto com as integrações avançadas.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAbrirAssinatura?.()}
          className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ver assinatura
        </button>
      </article>

      <article className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-sm font-bold tracking-tight text-foreground">Conta do Instagram</h2>
          <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Sem conta
          </span>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">Nenhuma conta do Instagram nesta unidade.</p>
        <button
          type="button"
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-brand-gold/40 px-4 text-sm font-semibold text-brand-gold hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-describedby="instagram-conta-nota"
        >
          <IconeInstagram className="h-4 w-4" />
          Conectar Instagram
        </button>
        <p id="instagram-conta-nota" className="mt-3 text-xs leading-relaxed text-muted-foreground">
          O Instagram entra no Gold Premium, junto com as integrações avançadas.
        </p>
      </article>
    </section>
  )
}

function RecursoPlanoBloqueado({
  titulo,
  mensagem,
  onVerPlanos,
}: {
  titulo: string
  mensagem: string
  onVerPlanos?: () => void
}) {
  return (
    <section className="flex min-h-[28rem] items-center justify-center px-4 py-16">
      <div className="flex max-w-sm flex-col items-center text-center">
        <span className="inline-flex size-[4.5rem] items-center justify-center rounded-full bg-primary/10 text-primary">
          <Lock className="h-8 w-8" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h2 className="mt-6 font-heading text-2xl font-bold tracking-tight text-foreground">
          {titulo}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{mensagem}</p>
        {onVerPlanos ? (
          <button
            type="button"
            onClick={onVerPlanos}
            className="mt-8 inline-flex h-11 items-center justify-center rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground hover:bg-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Ver planos
          </button>
        ) : (
          <Link
            href="/planos"
            className="mt-8 inline-flex h-11 items-center justify-center rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground hover:bg-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Ver planos
          </Link>
        )}
      </div>
    </section>
  )
}

function GestaoFinanceiroPainel({
  aba,
  onAba,
  agenda,
  servicos,
  profissionais,
  barbeariaId,
  barbeariaSlug,
  nomeBarbearia,
  endereco = '',
  assinaturaPaga = false,
  notasFiscais = false,
  gestaoEquipeComissao = true,
  onAbrirAssinatura,
}: {
  aba: AbaGestaoFinanceiro
  onAba: (aba: AbaGestaoFinanceiro) => void
  agenda: AgendamentoDetalhado[]
  servicos: Servico[]
  profissionais: Profissional[]
  barbeariaId: string
  barbeariaSlug?: string
  nomeBarbearia?: string
  endereco?: string
  assinaturaPaga?: boolean
  notasFiscais?: boolean
  gestaoEquipeComissao?: boolean
  onAbrirAssinatura?: () => void
}) {
  if (!gestaoEquipeComissao && abaExigeGestaoEquipe(aba)) {
    return (
      <RecursoPlanoBloqueado
        titulo="Gestão de equipe e comissão"
        mensagem="Acerto da equipe, comissionamento e metas entram a partir do plano Gold Pro."
        onVerPlanos={onAbrirAssinatura}
      />
    )
  }

  if (aba === 'caixa-do-dia') {
    return (
      <CaixaDoDia
        agenda={agenda}
        barbeariaId={barbeariaId}
        profissionais={profissionais}
        onAba={onAba}
        gestaoEquipeComissao={gestaoEquipeComissao}
        onRecursoBloqueado={onAbrirAssinatura}
      />
    )
  }

  if (aba === 'semana') {
    return (
      <SemanaNegocio
        agenda={agenda}
        barbeariaId={barbeariaId}
        onAba={onAba}
        gestaoEquipeComissao={gestaoEquipeComissao}
        onRecursoBloqueado={onAbrirAssinatura}
      />
    )
  }

  if (aba === 'acerto-equipe') {
    return (
      <AcertoEquipe
        agenda={agenda}
        barbeariaId={barbeariaId}
        barbeariaSlug={barbeariaSlug}
        onAba={onAba}
      />
    )
  }

  if (aba === 'contas') {
    return (
      <ContasNegocio
        barbeariaId={barbeariaId}
        onAba={onAba}
        gestaoEquipeComissao={gestaoEquipeComissao}
        onRecursoBloqueado={onAbrirAssinatura}
      />
    )
  }

  if (aba === 'fechamento-mes') {
    return (
      <FechamentoMes
        agenda={agenda}
        barbeariaId={barbeariaId}
        onAba={onAba}
        gestaoEquipeComissao={gestaoEquipeComissao}
        onRecursoBloqueado={onAbrirAssinatura}
      />
    )
  }

  if (aba === 'comissionamento') {
    return (
      <Comissionamento
        servicos={servicos}
        profissionais={profissionais}
        barbeariaId={barbeariaId}
      />
    )
  }

  if (aba === 'metas') {
    return <MetasEquipe profissionais={profissionais} barbeariaId={barbeariaId} />
  }

  if (aba === 'resultado-negocio') {
    return (
      <ResultadoNegocio
        agenda={agenda}
        barbeariaId={barbeariaId}
        nomeNegocio={nomeBarbearia}
      />
    )
  }

  if (aba === 'saldos') {
    return <SaldosNegocio agenda={agenda} barbeariaId={barbeariaId} />
  }

  if (aba === 'saldos-clientes') {
    return (
      <SaldosClientes
        agenda={agenda}
        profissionais={profissionais}
        barbeariaId={barbeariaId}
      />
    )
  }

  if (aba === 'movimentacao') {
    return (
      <MovimentacaoNegocio
        agenda={agenda}
        profissionais={profissionais}
        barbeariaId={barbeariaId}
      />
    )
  }

  if (aba === 'notas-fiscais') {
    if (!assinaturaPaga || !notasFiscais) {
      return (
        <RecursoPlanoBloqueado
          titulo="Notas fiscais no Gold Premium"
          mensagem="Cadastro fiscal, checklist, histórico e registro ilimitado de notas entram a partir do Gold Premium (R$ 99,90). A emissão automática via servidor fica na próxima etapa. O teste grátis não libera esta área."
          onVerPlanos={onAbrirAssinatura}
        />
      )
    }
    return (
      <NotasFiscaisPainel
        barbeariaId={barbeariaId}
        nomeBarbearia={nomeBarbearia}
        enderecoAtual={endereco}
        assinaturaAtiva={assinaturaPaga}
      />
    )
  }

  const rotulo = SUBMENU_FINANCEIRO.find((item) => item.id === aba)?.rotulo ?? 'Financeiro'

  return (
    <section className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-center">
      <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">{rotulo}</h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Esta seção ainda está em preparação nesta conta.
      </p>
    </section>
  )
}

function GestaoClientesPainel({
  aba,
  agenda,
  barbearia,
  profissionais = [],
  buscaInicial = '',
  onAtualizarAgenda,
}: {
  aba: AbaGestaoClientes
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
  profissionais?: Profissional[]
  buscaInicial?: string
  linkAgendamento?: string
  onAtualizarAgenda: () => Promise<boolean>
}) {
  if (aba === 'listagem') {
    return (
      <ListagemClientesComSimulador
        agenda={agenda}
        barbearia={barbearia}
        buscaInicial={buscaInicial}
        onAtualizarAgenda={onAtualizarAgenda}
      />
    )
  }

  if (aba === 'aniversarios') {
    return <AniversariosClientes agenda={agenda} barbearia={barbearia} />
  }

  if (aba === 'sumidos') {
    return <SumidosClientes agenda={agenda} barbearia={barbearia} />
  }

  if (aba === 'retornos') {
    return <RetornosClientes agenda={agenda} barbearia={barbearia} />
  }

  return (
    <AvaliacoesClientes
      agenda={agenda}
      barbearia={barbearia}
      profissionais={profissionais}
    />
  )
}

function ListagemClientesComSimulador({
  agenda,
  barbearia,
  buscaInicial = '',
  onAtualizarAgenda,
}: {
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
  buscaInicial?: string
  onAtualizarAgenda: () => Promise<boolean>
}) {
  const [clienteSimulado, setClienteSimulado] = useState<ClienteHistorico | null>(null)

  return (
    <>
      <ListagemClientes
        agenda={agenda}
        barbearia={barbearia}
        buscaInicial={buscaInicial}
        onSimularWhatsapp={setClienteSimulado}
        onAtualizarAgenda={onAtualizarAgenda}
      />
      {clienteSimulado ? (
        <SimuladorWhatsappModal
          cliente={clienteSimulado}
          onFechar={() => setClienteSimulado(null)}
          onAgendado={async () => {
            await onAtualizarAgenda()
          }}
          barbearia={barbearia}
        />
      ) : null}
    </>
  )
}

interface MensagemSimulada {
  autor: 'barbearia' | 'cliente'
  texto: string
}

function SimuladorWhatsappModal({
  cliente,
  barbearia,
  onFechar,
  onAgendado,
}: {
  cliente: ClienteHistorico
  barbearia: BarbeariaPublica
  onFechar: () => void
  onAgendado: () => Promise<void>
}) {
  const [mensagens, setMensagens] = useState<MensagemSimulada[]>(() => [
    { autor: 'barbearia', texto: montarMensagemWhatsappRetorno(cliente, barbearia.nome) },
  ])
  const [resposta, setResposta] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [encerrado, setEncerrado] = useState(false)

  useEffect(() => {
    function aoPressionarTecla(event: KeyboardEvent) {
      if (event.key === 'Escape' && !enviando) onFechar()
    }
    window.addEventListener('keydown', aoPressionarTecla)
    return () => window.removeEventListener('keydown', aoPressionarTecla)
  }, [enviando, onFechar])

  async function enviarRespostaCliente(textoBruto: string) {
    const texto = textoBruto.trim()
    if (!texto || enviando) return

    setMensagens((atuais) => [...atuais, { autor: 'cliente', texto }])
    setResposta('')

    const primeiroNome = cliente.nome.trim().split(/\s+/)[0] || cliente.nome

    if (texto === '1') {
      setEnviando(true)
      try {
        const { dataAtual, horaAtual } = dataHoraLocalAtual()
        const resultado = await reagendarAutomaticoAdmin({
          barbeariaSlug: barbearia.slug,
          servicoId: cliente.ultimoServicoId,
          profissionalId: cliente.ultimoProfissionalId,
          data: cliente.proximaDataSugerida,
          horario: cliente.ultimoHorario,
          clienteNome: cliente.nome,
          telefone: cliente.telefone,
          dataAtual,
          horaAtual,
        })

        if (resultado.ok) {
          setMensagens((atuais) => [
            ...atuais,
            {
              autor: 'barbearia',
              texto: `Perfeito, ${primeiroNome}! Seu novo horário de ${resultado.valor.servicoNome} com ${resultado.valor.profissionalNome} foi reagendado automaticamente para ${formatarDataCurta(resultado.valor.data)} às ${resultado.valor.horario}. Até lá!`,
            },
          ])
          setEncerrado(true)
          await onAgendado()
        } else {
          setMensagens((atuais) => [
            ...atuais,
            {
              autor: 'barbearia',
              texto: `Não foi possível reagendar automaticamente para ${formatarDataCurta(cliente.proximaDataSugerida)} às ${cliente.ultimoHorario}: ${resultado.mensagem} Por favor, escolha outro horário pelo nosso app!`,
            },
          ])
        }
      } catch {
        setMensagens((atuais) => [
          ...atuais,
          {
            autor: 'barbearia',
            texto: 'Ocorreu um erro ao tentar reagendar automaticamente. Tente novamente.',
          },
        ])
      } finally {
        setEnviando(false)
      }
      return
    }

    if (texto === '2') {
      setMensagens((atuais) => [
        ...atuais,
        {
          autor: 'barbearia',
          texto: `Tudo bem, ${primeiroNome}! Mensagem desconsiderada. Quando quiser cortar o cabelo, é só chamar ou agendar pelo app. Até a próxima!`,
        },
      ])
      setEncerrado(true)
      return
    }

    setMensagens((atuais) => [
      ...atuais,
      {
        autor: 'barbearia',
        texto: 'Não entendi sua resposta. Digite 1 para reagendar ou digite 2 para desconsiderar a mensagem.',
      },
    ])
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-simulador-whatsapp"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm"
    >
      <div className="flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border bg-emerald-950/60 px-4 py-3">
          <div>
            <h2 id="titulo-simulador-whatsapp" className="text-sm font-semibold text-white">
              Simulador WhatsApp · {cliente.nome}
            </h2>
            <p className="text-xs text-emerald-300/80">
              {formatarTelefone(cliente.telefone)} · Teste automático (opções 1 e 2)
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            disabled={enviando}
            aria-label="Fechar simulador"
            className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex max-h-80 flex-col gap-2.5 overflow-y-auto bg-[#12181c] p-4">
          {mensagens.map((msg, idx) => (
            <div
              key={idx}
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                msg.autor === 'barbearia'
                  ? 'self-start rounded-tl-none bg-[#202c33] text-white/90'
                  : 'self-end rounded-tr-none bg-emerald-700 text-white'
              }`}
            >
              {msg.texto}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 border-t border-border bg-card p-3">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={enviando || encerrado}
              onClick={() => enviarRespostaCliente('1')}
            >
              Simular cliente: 1 (Reagendar)
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={enviando || encerrado}
              onClick={() => enviarRespostaCliente('2')}
            >
              Simular cliente: 2 (Desconsiderar)
            </Button>
          </div>

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              enviarRespostaCliente(resposta)
            }}
          >
            <input
              type="text"
              value={resposta}
              onChange={(event) => setResposta(event.target.value)}
              disabled={enviando || encerrado}
              placeholder={
                encerrado ? 'Conversa encerrada.' : 'Digite 1, 2 ou outra resposta do cliente…'
              }
              className={`${classeCampo} flex-1 text-xs`}
            />
            <Button type="submit" size="sm" disabled={enviando || encerrado || !resposta.trim()}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

function FormServico({
  servicos,
  onSalvar,
}: {
  servicos: Servico[]
  onSalvar: (dados: {
    id?: string
    nome: string
    duracaoMinutos: number
    preco: number
    ativo: boolean
  }) => Promise<boolean>
}) {
  const [id, setId] = useState<string>()
  const [nome, setNome] = useState('')
  const [duracao, setDuracao] = useState('30')
  const [preco, setPreco] = useState('45')
  const [ativo, setAtivo] = useState(true)

  function limpar() {
    setId(undefined)
    setNome('')
    setDuracao('30')
    setPreco('45')
    setAtivo(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        className="grid gap-3 rounded-xl border border-border p-4"
        onSubmit={async (event) => {
          event.preventDefault()
          const salvou = await onSalvar({
            id,
            nome,
            duracaoMinutos: Number(duracao),
            preco: Number(preco),
            ativo,
          })
          if (salvou) limpar()
        }}
      >
        <h2 className="font-medium">{id ? 'Editar serviço' : 'Novo serviço'}</h2>
        <label className="flex flex-col gap-1 text-sm">
          Nome
          <input
            className={classeCampo}
            value={nome}
            onChange={(event) => setNome(event.target.value)}
            required
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Duração (min)
            <input
              className={classeCampo}
              type="number"
              min={1}
              step={1}
              value={duracao}
              onChange={(event) => setDuracao(event.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Preço (R$)
            <input
              className={classeCampo}
              type="number"
              min={0}
              step="0.01"
              value={preco}
              onChange={(event) => setPreco(event.target.value)}
              required
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={ativo}
            onChange={(event) => setAtivo(event.target.checked)}
          />
          Ativo para novas reservas
        </label>
        <div className="flex gap-2">
          <Button type="submit">Salvar serviço</Button>
          {id ? (
            <Button type="button" variant="outline" onClick={limpar}>
              Cancelar edição
            </Button>
          ) : null}
        </div>
      </form>

      <div className="flex flex-col gap-2">
        {servicos.map((servico) => (
          <button
            key={servico.id}
            type="button"
            className="rounded-xl border border-border px-4 py-3 text-left hover:bg-muted"
            onClick={() => {
              setId(servico.id)
              setNome(servico.nome)
              setDuracao(String(servico.duracaoMinutos))
              setPreco(String(servico.preco))
              setAtivo(servico.ativo)
            }}
          >
            <span className="font-medium">{servico.nome}</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {servico.duracaoMinutos} min · {formatarPreco(servico.preco)} ·{' '}
              {servico.ativo ? 'Ativo' : 'Inativo'}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function FormProfissional({
  profissionais,
  onSalvar,
  onExcluir,
  maxProfissionais = Number.POSITIVE_INFINITY,
  planoNome = null,
  onUpgrade,
}: {
  profissionais: Profissional[]
  onSalvar: (dados: { id?: string; nome: string; ativo: boolean }) => Promise<boolean>
  onExcluir: (id: string) => Promise<boolean>
  maxProfissionais?: number
  planoNome?: string | null
  onUpgrade?: () => void
}) {
  const [id, setId] = useState<string>()
  const [nome, setNome] = useState('')
  const [ativo, setAtivo] = useState(true)
  const [paraExcluir, setParaExcluir] = useState<Profissional | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const noLimite =
    Number.isFinite(maxProfissionais) && profissionais.length >= maxProfissionais
  const bloqueadoNovo = !id && noLimite

  function limpar() {
    setId(undefined)
    setNome('')
    setAtivo(true)
  }

  async function confirmarExclusao() {
    if (!paraExcluir) return
    setExcluindo(true)
    try {
      const excluiu = await onExcluir(paraExcluir.id)
      if (excluiu && id === paraExcluir.id) limpar()
    } finally {
      setExcluindo(false)
      setParaExcluir(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {noLimite && !id ? (
        <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm text-muted-foreground">
          <p>{mensagemLimiteProfissionais(maxProfissionais, planoNome)}</p>
          {onUpgrade ? (
            <Button type="button" className="mt-3" onClick={onUpgrade}>
              Ver planos
            </Button>
          ) : null}
        </div>
      ) : (
        <form
          className="grid gap-3 rounded-xl border border-border p-4"
          onSubmit={async (event) => {
            event.preventDefault()
            if (bloqueadoNovo) return
            const salvou = await onSalvar({ id, nome, ativo })
            if (salvou) limpar()
          }}
        >
          <h2 className="font-medium">{id ? 'Editar profissional' : 'Novo profissional'}</h2>
          <label className="flex flex-col gap-1 text-sm">
            Nome
            <input
              className={classeCampo}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              required
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(event) => setAtivo(event.target.checked)}
            />
            Ativo para novas reservas
          </label>
          <div className="flex gap-2">
            <Button type="submit">Salvar profissional</Button>
            {id ? (
              <Button type="button" variant="outline" onClick={limpar}>
                Cancelar edição
              </Button>
            ) : null}
          </div>
        </form>
      )}
      <div className="flex flex-col gap-2">
        {profissionais.map((profissional) => (
          <div
            key={profissional.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
          >
            <button
              type="button"
              className="flex-1 text-left hover:opacity-85"
              onClick={() => {
                setId(profissional.id)
                setNome(profissional.nome)
                setAtivo(profissional.ativo)
              }}
            >
              <span className="font-medium">{profissional.nome}</span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {profissional.ativo ? 'Ativo' : 'Inativo'}
              </span>
            </button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-red-400/40 text-red-300 hover:bg-red-500/15 hover:text-red-200"
              onClick={() => setParaExcluir(profissional)}
            >
              Excluir
            </Button>
          </div>
        ))}
      </div>

      {paraExcluir ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-excluir-profissional"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl shadow-black/25">
            <h3 id="titulo-excluir-profissional" className="text-lg font-semibold">
              Excluir profissional?
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Tem certeza que deseja excluir <strong>{paraExcluir.nome}</strong>? Essa ação não pode
              ser desfeita.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={excluindo}
                onClick={() => setParaExcluir(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={excluindo}
                onClick={confirmarExclusao}
              >
                {excluindo ? 'Excluindo…' : 'Sim, excluir'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function FormExpediente({
  expediente,
  onChange,
  onSalvar,
}: {
  expediente: Configuracao['expediente']
  onChange: (expediente: Configuracao['expediente']) => void
  onSalvar: () => void
}) {
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        onSalvar()
      }}
    >
      {ORDEM_DIAS.map((dia) => {
        const bloco = expediente[dia]
        return (
          <div
            key={dia}
            className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1.2fr_auto_1fr_1fr] sm:items-end"
          >
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={bloco.aberto}
                onChange={(event) =>
                  onChange({
                    ...expediente,
                    [dia]: {
                      ...bloco,
                      aberto: event.target.checked,
                      inicio: event.target.checked ? (bloco.inicio ?? '09:00') : null,
                      fim: event.target.checked ? (bloco.fim ?? '19:00') : null,
                    },
                  })
                }
              />
              {ROTULO_DIA[dia]}
            </label>
            <span className="text-sm text-muted-foreground">
              {bloco.aberto ? 'Aberto' : 'Fechado'}
            </span>
            <label className="flex flex-col gap-1 text-sm">
              Início
              <input
                className={classeCampo}
                type="time"
                disabled={!bloco.aberto}
                value={bloco.inicio ?? ''}
                onChange={(event) =>
                  onChange({ ...expediente, [dia]: { ...bloco, inicio: event.target.value } })
                }
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Fim
              <input
                className={classeCampo}
                type="time"
                disabled={!bloco.aberto}
                value={bloco.fim ?? ''}
                onChange={(event) =>
                  onChange({ ...expediente, [dia]: { ...bloco, fim: event.target.value } })
                }
              />
            </label>
          </div>
        )
      })}
      <Button type="submit" className="self-start">
        Salvar expediente
      </Button>
    </form>
  )
}

function JanelaPoliticaMulta({
  politicaInicial,
  onFechar,
  onSalvar,
}: {
  politicaInicial: PoliticaMultaCancelamento
  onFechar: () => void
  onSalvar: (politica: PoliticaMultaCancelamento) => void
}) {
  const [ativa, setAtiva] = useState(politicaInicial.ativa)
  const [horas, setHoras] = useState(String(politicaInicial.horasAntecedencia))
  const [percentual, setPercentual] = useState(String(politicaInicial.percentual))

  useEffect(() => {
    function aoPressionarTecla(event: KeyboardEvent) {
      if (event.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', aoPressionarTecla)
    return () => window.removeEventListener('keydown', aoPressionarTecla)
  }, [onFechar])

  function salvar(event: React.FormEvent) {
    event.preventDefault()
    const horasNum = Math.max(0, Math.min(48, Number(horas) || 0))
    const percNum = Math.max(0, Math.min(100, Number(percentual) || 0))
    onSalvar({
      ativa,
      horasAntecedencia: horasNum,
      percentual: percNum,
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-politica-multa"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl shadow-black/25">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="titulo-politica-multa" className="text-lg font-semibold">
              Multa por cancelamento (opcional)
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              A cobrança da multa fica a critério do administrador.
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar janela"
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-4 flex flex-col gap-4" onSubmit={salvar}>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
            <span>Exibir aviso de multa ao cliente</span>
            <input
              type="checkbox"
              checked={ativa}
              onChange={(event) => setAtiva(event.target.checked)}
              className="h-4 w-4 accent-brand-gold"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Limite de antecedência (horas)
              <input
                className={classeCampo}
                type="number"
                min={0}
                max={48}
                step={0.5}
                disabled={!ativa}
                value={horas}
                onChange={(event) => setHoras(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Percentual da multa (%)
              <input
                className={classeCampo}
                type="number"
                min={0}
                max={100}
                step={5}
                disabled={!ativa}
                value={percentual}
                onChange={(event) => setPercentual(event.target.value)}
              />
            </label>
          </div>

          <p className="text-xs text-muted-foreground">
            {ativa
              ? `Se o cliente cancelar com menos de ${horas || 0}h de antecedência, verá o aviso de multa de ${percentual || 0}% no próximo atendimento.`
              : 'Com a multa desativada, nenhum aviso de cobrança será exibido ao cliente.'}
          </p>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </div>
        </form>
      </div>
    </div>
  )
}
