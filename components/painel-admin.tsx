'use client'

import { Bot, Download, Lock, MessageCircle, Send, X } from 'lucide-react'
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
  type AlertaPainel,
  type AvisoPainel,
  type ResultadoBusca,
  type SecaoPainel,
} from '@/components/painel/casca-admin'
import { EstadoCompartilharLink, InicioPainel, type AbaGestaoAgenda } from '@/components/painel/inicio-painel'
import { LembretesPainel } from '@/components/painel/lembretes-painel'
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
import { calcularResumoConcluidos, gerarPlanilhaCsv } from '@/utils/relatorio-financeiro'
import {
  lerPoliticaMulta,
  POLITICA_MULTA_PADRAO,
  salvarPoliticaMulta,
  type PoliticaMultaCancelamento,
} from '@/utils/politica-multa'
import {
  construirHistoricoClientes,
  gerarLinkWhatsapp,
  gerarLinkWhatsappLembrete,
  gerarPlanilhaClientesCsv,
  montarMensagemWhatsappRetorno,
  type ClienteHistorico,
} from '@/utils/clientes'

const CHAVE_ALIQUOTA_IMPOSTO = 'barbershop_aliquota_imposto'
const CHAVE_DIAS_RETORNO = 'barbershop_dias_retorno_7'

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
  const [politicaMulta, setPoliticaMulta] =
    useState<PoliticaMultaCancelamento>(POLITICA_MULTA_PADRAO)
  const rotas = rotasDaBarbearia(barbearia.slug)
  const linkAgendar = useUrlPublica(rotas.agendar)
  const chaveAvisos = `barbergold-avisos-painel:${barbearia.id}`

  const disponibilidade = useMemo(
    () => (expediente ? avaliarAgendaOnline({ servicos, profissionais, expediente }) : null),
    [expediente, servicos, profissionais],
  )
  const configPendente = configInicialCarregada && cargaOk && !configFalhou && !configInicial?.concluida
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
    setEntrou(false)
    setUsuario(null)
    setSenha('')
    setErro('')
    setAviso('')
    setErroConfig('')
    setCargaOk(false)
    setBusca('')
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
      setFiltroAgenda(item.termo)
      setSecao('agenda')
      return
    }
    setFiltroClientes(item.termo)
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
        onSalvar={async (dados) => {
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
      secao={secao}
      onSecao={(proxima) => {
        setSecao(proxima)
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
      carregando={!configInicialCarregada}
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

      {!cargaOk ? (
        <PainelErroCarga
          mensagem={erro || 'Não foi possível carregar os dados da conta.'}
          onTentar={() => {
            void tentarDeNovo()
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
          onIrPara={setSecao}
          nomeUsuario={usuario?.nome ?? ''}
          personalizacao={personalizacao}
          regras={regras}
        />
      ) : secao === 'agenda' ? (
        <AgendaLista
          agenda={agenda}
          profissionais={profissionais}
          nomeBarbearia={barbearia.nome}
          buscaInicial={filtroAgenda}
          linkAgendamento={linkAgendar}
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
        <RecursoPlanoBloqueado
          titulo="WhatsApp Business"
          mensagem="Este recurso está disponível nos planos pagos. Ative sua assinatura para desbloquear."
        />
      ) : secao === 'instagram' ? (
        <RecursoPlanoBloqueado
          titulo="Instagram"
          mensagem="O Instagram está em testes. Por enquanto, só conecta a conta liberada pelo suporte. Para liberar uma conta, fale com o suporte e mande o @ dela. O Instagram entra com a assinatura paga, como o WhatsApp oficial."
        />
      ) : secao === 'clientes' ? (
        <div className="flex flex-col gap-4">
          <HistoricoClientes
            agenda={agenda}
            barbearia={barbearia}
            buscaInicial={secao === 'clientes' ? filtroClientes : ''}
            linkAgendamento={linkAgendar}
            onAtualizarAgenda={carregar}
          />
        </div>
      ) : secao === 'financeiro' ? (
        <ContabilidadePainel agenda={agenda} barbeariaId={barbearia.id} />
      ) : secao === 'lembretes' ? (
        <LembretesPainel agenda={agenda} nomeBarbearia={barbearia.nome} />
      ) : (
        <p className="text-sm text-muted-foreground">Carregando os dados desta seção…</p>
      )}
    </CascaAdmin>
  )
}

function RecursoPlanoBloqueado({ titulo, mensagem }: { titulo: string; mensagem: string }) {
  return (
    <section className="flex min-h-[24rem] items-center justify-center px-4 py-12">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="inline-flex size-16 items-center justify-center rounded-full bg-brand-gold/15 text-brand-gold">
          <Lock className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-5 font-heading text-xl font-bold tracking-tight text-foreground">{titulo}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mensagem}</p>
        <Link
          href="/planos"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Ver planos
        </Link>
      </div>
    </section>
  )
}

function AgendaLista({
  agenda,
  profissionais,
  nomeBarbearia,
  buscaInicial = '',
  linkAgendamento = '',
  onConcluir,
}: {
  agenda: AgendamentoDetalhado[]
  profissionais: Profissional[]
  nomeBarbearia: string
  buscaInicial?: string
  linkAgendamento?: string
  onConcluir: (id: string) => void
}) {
  const [busca, setBusca] = useState(buscaInicial)
  const [dataFiltro, setDataFiltro] = useState('')
  const [profissionalFiltro, setProfissionalFiltro] = useState('todos')
  const [statusFiltro, setStatusFiltro] = useState<'Todos' | AgendamentoDetalhado['status']>('Todos')

  useEffect(() => {
    setBusca(buscaInicial)
  }, [buscaInicial])

  if (agenda.length === 0) {
    return (
      <EstadoCompartilharLink
        link={linkAgendamento}
        titulo="A agenda ainda não tem horários"
        descricao="Compartilhe o link de agendamento para começar a receber clientes."
      />
    )
  }

  const termo = busca.trim().toLowerCase()
  const termoDigitos = termo.replace(/\D/g, '')

  const filtrados = agenda.filter((item) => {
    if (statusFiltro !== 'Todos' && item.status !== statusFiltro) return false
    if (profissionalFiltro !== 'todos' && item.profissionalId !== profissionalFiltro) return false
    if (dataFiltro && item.data !== dataFiltro) return false
    if (termo) {
      const bateNome = item.clienteNome.toLowerCase().includes(termo)
      const bateTelefone = termoDigitos ? item.telefone.includes(termoDigitos) : false
      const bateServico = item.servicoNome.toLowerCase().includes(termo)
      if (!bateNome && !bateTelefone && !bateServico) return false
    }
    return true
  })

  const contagens = {
    Todos: agenda.length,
    Agendado: agenda.filter((i) => i.status === 'Agendado').length,
    Concluído: agenda.filter((i) => i.status === 'Concluído').length,
    Cancelado: agenda.filter((i) => i.status === 'Cancelado').length,
  }

  const temFiltroAtivo =
    Boolean(busca.trim()) ||
    Boolean(dataFiltro) ||
    profissionalFiltro !== 'todos' ||
    statusFiltro !== 'Todos'

  function filtrarHoje() {
    const hoje = new Date()
    const iso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`
    setDataFiltro(iso)
  }

  function limparFiltros() {
    setBusca('')
    setDataFiltro('')
    setProfissionalFiltro('todos')
    setStatusFiltro('Todos')
  }

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Filtros da agenda"
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          {(['Todos', 'Agendado', 'Concluído', 'Cancelado'] as const).map((status) => (
            <Button
              key={status}
              type="button"
              size="sm"
              variant={statusFiltro === status ? 'default' : 'outline'}
              onClick={() => setStatusFiltro(status)}
            >
              {status} ({contagens[status]})
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <input
            type="search"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar cliente, telefone ou serviço…"
            className={classeCampo}
          />

          <select
            aria-label="Filtrar por profissional"
            value={profissionalFiltro}
            onChange={(event) => setProfissionalFiltro(event.target.value)}
            className={classeCampo}
          >
            <option value="todos">Todos os profissionais</option>
            {profissionais.map((prof) => (
              <option key={prof.id} value={prof.id}>
                {prof.nome}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <input
              type="date"
              aria-label="Filtrar por data"
              value={dataFiltro}
              onChange={(event) => setDataFiltro(event.target.value)}
              className={`${classeCampo} flex-1 [color-scheme:dark]`}
            />
            <Button type="button" variant="outline" size="sm" onClick={filtrarHoje}>
              Hoje
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Mostrando {filtrados.length} de {agenda.length}{' '}
            {agenda.length === 1 ? 'agendamento' : 'agendamentos'}
          </span>
          {temFiltroAtivo ? (
            <button
              type="button"
              onClick={limparFiltros}
              className="font-medium text-amber-400 hover:underline"
            >
              Limpar filtros
            </button>
          ) : null}
        </div>
      </section>

      {filtrados.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum agendamento encontrado com os filtros selecionados.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {filtrados.map((item) => (
            <article key={item.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-medium">{item.clienteNome}</h2>
                <span className="text-sm text-muted-foreground">{item.status}</span>
              </div>
              <p className="mt-1 text-sm">{formatarTelefone(item.telefone)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.servicoNome} · {item.profissionalNome}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {formatarDataCurta(item.data)} · {item.horario} · {formatarPreco(item.preco)}
              </p>
              {item.observacoes ? <p className="mt-2 text-sm">{item.observacoes}</p> : null}
              {item.status === 'Agendado' ? (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button type="button" onClick={() => onConcluir(item.id)}>
                    Concluir atendimento
                  </Button>
                  <a
                    href={gerarLinkWhatsappLembrete(item, nomeBarbearia)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-600/15 px-3 text-sm font-medium text-emerald-300 transition hover:bg-emerald-600/25"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Enviar lembrete
                  </a>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function ContabilidadePainel({
  agenda,
  barbeariaId,
}: {
  agenda: AgendamentoDetalhado[]
  barbeariaId: string
}) {
  const chaveAliquota = chaveStorageDaBarbearia(CHAVE_ALIQUOTA_IMPOSTO, barbeariaId)
  const [aliquotaTexto, setAliquotaTexto] = useState('6')

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(chaveAliquota)
      if (salvo !== null) setAliquotaTexto(salvo)
    } catch {
      // ignora erro de leitura
    }
  }, [chaveAliquota])

  function atualizarAliquota(valor: string) {
    setAliquotaTexto(valor)
    try {
      window.localStorage.setItem(chaveAliquota, valor)
    } catch {
      // ignora erro de escrita
    }
  }

  const aliquotaNumero = Number(aliquotaTexto.replace(',', '.'))
  const resumo = calcularResumoConcluidos(
    agenda,
    Number.isFinite(aliquotaNumero) ? aliquotaNumero : 0,
  )

  function baixarPlanilha() {
    const csv = gerarPlanilhaCsv(agenda, resumo.aliquotaImposto)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const hoje = new Date()
    const dataArquivo = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`
    const link = document.createElement('a')
    link.href = url
    link.download = `relatorio-barbearia-${dataArquivo}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label="Resumo financeiro dos serviços concluídos"
        className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium">Resumo dos serviços concluídos</h2>
            <p className="text-xs text-muted-foreground">
              Contabilização automática após a conclusão dos atendimentos.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={baixarPlanilha}
            disabled={resumo.quantidadeConcluidos === 0}
          >
            <Download className="h-4 w-4" />
            <span>Baixar planilha (.csv)</span>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border/70 bg-background/40 p-3">
            <p className="text-xs text-muted-foreground">Serviços concluídos</p>
            <p className="mt-1 text-lg font-semibold">{resumo.quantidadeConcluidos}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/40 p-3">
            <p className="text-xs text-muted-foreground">Valor total (bruto)</p>
            <p className="mt-1 text-lg font-semibold">{formatarPreco(resumo.totalBruto)}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/40 p-3">
            <p className="text-xs text-muted-foreground">
              Imposto ({resumo.aliquotaImposto.toFixed(1).replace('.', ',')}%)
            </p>
            <p className="mt-1 text-lg font-semibold text-amber-400">
              {formatarPreco(resumo.valorImposto)}
            </p>
          </div>
          <div className="rounded-lg border border-border/70 bg-background/40 p-3">
            <p className="text-xs text-muted-foreground">Rendimento líquido</p>
            <p className="mt-1 text-lg font-semibold text-emerald-400">
              {formatarPreco(resumo.totalLiquido)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <label className="flex items-center gap-2">
            <span>Alíquota de imposto (%):</span>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={aliquotaTexto}
              onChange={(event) => atualizarAliquota(event.target.value)}
              className={`${classeCampo} w-24 py-1 text-xs`}
            />
          </label>
          <span>Padrão 6% (Simples Nacional). Ajuste conforme o regime da barbearia.</span>
        </div>
      </section>

      {resumo.itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum serviço concluído ainda para contabilizar.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            Atendimentos contabilizados ({resumo.itens.length})
          </h3>
          {resumo.itens.map((item) => {
            const impostoItem = Number(item.preco || 0) * (resumo.aliquotaImposto / 100)
            const liquidoItem = Number(item.preco || 0) - impostoItem
            return (
              <article
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3.5 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {item.servicoNome} · {item.clienteNome}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatarDataCurta(item.data)} às {item.horario} · {item.profissionalNome}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-medium">{formatarPreco(item.preco)}</p>
                  <p className="text-muted-foreground">
                    Imposto: {formatarPreco(impostoItem)} · Líquido:{' '}
                    <span className="text-emerald-400">{formatarPreco(liquidoItem)}</span>
                  </p>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

function HistoricoClientes({
  agenda,
  barbearia,
  buscaInicial = '',
  linkAgendamento = '',
  onAtualizarAgenda,
}: {
  agenda: AgendamentoDetalhado[]
  barbearia: BarbeariaPublica
  buscaInicial?: string
  linkAgendamento?: string
  onAtualizarAgenda: () => Promise<boolean>
}) {
  const chaveDias = chaveStorageDaBarbearia(CHAVE_DIAS_RETORNO, barbearia.id)
  const [busca, setBusca] = useState(buscaInicial)
  const [diasTexto, setDiasTexto] = useState('7')
  const [clienteSimulado, setClienteSimulado] = useState<ClienteHistorico | null>(null)

  useEffect(() => {
    setBusca(buscaInicial)
  }, [buscaInicial])

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(chaveDias)
      if (salvo !== null) setDiasTexto(salvo)
    } catch {
      // ignora erro de leitura
    }
  }, [chaveDias])

  function atualizarDias(valor: string) {
    setDiasTexto(valor)
    try {
      window.localStorage.setItem(chaveDias, valor)
    } catch {
      // ignora erro de escrita
    }
  }

  const diasNumero = Number(diasTexto)
  const diasValidos = Number.isFinite(diasNumero) && diasNumero >= 1 ? Math.round(diasNumero) : 7
  const todosClientes = construirHistoricoClientes(agenda, diasValidos)
  const termo = busca.trim().toLowerCase()
  const clientes = termo
    ? todosClientes.filter(
        (c) =>
          c.nome.toLowerCase().includes(termo) ||
          c.telefone.includes(termo.replace(/\D/g, '') || termo),
      )
    : todosClientes

  function baixarBaseClientes() {
    const csv = gerarPlanilhaClientesCsv(clientes)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const hoje = new Date()
    const dataArquivo = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`
    const link = document.createElement('a')
    link.href = url
    link.download = `base-clientes-barbearia-${dataArquivo}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-medium">Base e histórico de clientes ({todosClientes.length})</h2>
            <p className="text-xs text-muted-foreground">
              Gerado automaticamente a partir dos agendamentos. Envie lembrete no WhatsApp com a
              próxima data sugerida.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={baixarBaseClientes}
            disabled={clientes.length === 0}
          >
            <Download className="h-4 w-4" />
            <span>Baixar base (.csv)</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar cliente por nome ou telefone…"
            className={`${classeCampo} min-w-[220px] flex-1`}
          />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Sugerir retorno em (dias):</span>
            <input
              type="number"
              min="1"
              max="365"
              value={diasTexto}
              onChange={(event) => atualizarDias(event.target.value)}
              className={`${classeCampo} w-20 py-1 text-xs`}
            />
          </label>
        </div>
      </section>

      {clientes.length === 0 ? (
        todosClientes.length === 0 ? (
          <EstadoCompartilharLink
            link={linkAgendamento}
            titulo="Nenhum cliente ainda"
            descricao="Compartilhe o link de agendamento para começar a receber clientes. A base é montada a partir dos horários reais."
          />
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum cliente encontrado para essa busca.</p>
        )
      ) : (
        <div className="flex flex-col gap-3">
          {clientes.map((cliente) => (
            <article
              key={cliente.telefone}
              className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">{cliente.nome}</h3>
                  <p className="text-sm text-muted-foreground">
                    {formatarTelefone(cliente.telefone)} · {cliente.totalAgendamentos}{' '}
                    {cliente.totalAgendamentos === 1 ? 'agendamento' : 'agendamentos'} (
                    {cliente.totalConcluidos}{' '}
                    {cliente.totalConcluidos === 1 ? 'concluído' : 'concluídos'})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setClienteSimulado(cliente)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25"
                  >
                    <Bot className="h-4 w-4" />
                    <span>Testar automático</span>
                  </button>

                  <a
                    href={gerarLinkWhatsapp(cliente, barbearia.nome)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Enviar WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 rounded-lg border border-border/70 bg-background/40 p-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground">Último atendimento: </span>
                  <span className="font-medium">
                    {cliente.ultimoServico} em {formatarDataCurta(cliente.ultimaData)} às{' '}
                    {cliente.ultimoHorario}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Próxima data sugerida: </span>
                  <span className="font-medium text-amber-400">
                    {formatarDataCurta(cliente.proximaDataSugerida)} às {cliente.ultimoHorario}
                  </span>
                </div>
              </div>

              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer font-medium text-foreground/80 hover:text-foreground">
                  Ver histórico de datas e horários ({cliente.historico.length})
                </summary>
                <ul className="mt-2 flex flex-col gap-1.5 border-t border-border/60 pt-2">
                  {cliente.historico.map((reg) => (
                    <li key={reg.id} className="flex flex-wrap justify-between gap-2">
                      <span>
                        {formatarDataCurta(reg.data)} às {reg.horario} · {reg.servicoNome} (
                        {reg.profissionalNome})
                      </span>
                      <span>{reg.status}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </article>
          ))}
        </div>
      )}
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
    </div>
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
}: {
  profissionais: Profissional[]
  onSalvar: (dados: { id?: string; nome: string; ativo: boolean }) => Promise<boolean>
  onExcluir: (id: string) => Promise<boolean>
}) {
  const [id, setId] = useState<string>()
  const [nome, setNome] = useState('')
  const [ativo, setAtivo] = useState(true)
  const [paraExcluir, setParaExcluir] = useState<Profissional | null>(null)
  const [excluindo, setExcluindo] = useState(false)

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
      <form
        className="grid gap-3 rounded-xl border border-border p-4"
        onSubmit={async (event) => {
          event.preventDefault()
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
