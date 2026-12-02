'use client'

import { Download, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  adminAutenticado,
  carregarAdmin,
  concluirReserva,
  entrarAdmin,
  excluirProfissionalAdmin,
  salvarExpedienteAdmin,
  salvarProfissionalAdmin,
  salvarServicoAdmin,
  salvarTelefoneContatoAdmin,
  sairAdmin,
} from '@/app/acoes'
import { Button } from '@/components/ui/button'
import { Aviso, Pagina, classeCampo } from '@/components/ui-app'
import { ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import type { AgendamentoDetalhado, Configuracao, Profissional, Servico } from '@/models/tipos'
import { formatarDataCurta, formatarPreco } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'
import { calcularResumoConcluidos, gerarPlanilhaCsv } from '@/utils/relatorio-financeiro'
import {
  construirHistoricoClientes,
  gerarLinkWhatsapp,
  gerarPlanilhaClientesCsv,
} from '@/utils/clientes'

const CHAVE_ALIQUOTA_IMPOSTO = 'barbershop_aliquota_imposto'
const CHAVE_DIAS_RETORNO = 'barbershop_dias_retorno'

type Aba = 'agenda' | 'clientes' | 'servicos' | 'profissionais' | 'expediente' | 'contato'

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'agenda', rotulo: 'Agenda' },
  { id: 'clientes', rotulo: 'Clientes' },
  { id: 'servicos', rotulo: 'Serviços' },
  { id: 'profissionais', rotulo: 'Profissionais' },
  { id: 'expediente', rotulo: 'Expediente' },
  { id: 'contato', rotulo: 'Contato' },
]

export function PainelAdmin() {
  const [verificando, setVerificando] = useState(true)
  const [entrou, setEntrou] = useState(false)
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [aba, setAba] = useState<Aba>('agenda')
  const [agenda, setAgenda] = useState<AgendamentoDetalhado[]>([])
  const [servicos, setServicos] = useState<Servico[]>([])
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [expediente, setExpediente] = useState<Configuracao['expediente'] | null>(null)
  const [telefoneContato, setTelefoneContato] = useState('')
  const [aviso, setAviso] = useState('')

  async function carregar(): Promise<boolean> {
    const resultado = await carregarAdmin()
    if (!resultado.ok) {
      setEntrou(false)
      setErro(resultado.mensagem)
      return false
    }
    setAgenda(resultado.valor.agenda)
    setServicos(resultado.valor.servicos)
    setProfissionais(resultado.valor.profissionais)
    setExpediente(resultado.valor.expediente)
    setTelefoneContato(resultado.valor.telefoneContato)
    return true
  }

  useEffect(() => {
    let cancelado = false
    adminAutenticado()
      .then(async (ativa) => {
        if (cancelado) return
        if (ativa) {
          setEntrou(true)
          await carregar()
        }
      })
      .finally(() => {
        if (!cancelado) setVerificando(false)
      })
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function entrar(event: React.FormEvent) {
    event.preventDefault()
    const resultado = await entrarAdmin(senha)
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return
    }
    setEntrou(true)
    setErro('')
    await carregar()
  }

  async function sair() {
    await sairAdmin()
    setEntrou(false)
    setSenha('')
    setErro('')
    setAviso('')
  }

  if (verificando) {
    return (
      <Pagina titulo="Administração" descricao="Verificando acesso…">
        <span />
      </Pagina>
    )
  }

  if (!entrou) {
    return (
      <Pagina titulo="Administração" descricao="Área do dono. Informe a senha para entrar.">
        <form className="flex flex-col gap-3" onSubmit={entrar}>
          <label className="flex flex-col gap-1 text-sm">
            Senha
            <input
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
      </Pagina>
    )
  }

  return (
    <Pagina titulo="Administração" descricao="Cadastros, expediente e agenda da barbearia." larga>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1" role="tablist">
          {ABAS.map((item) => (
            <Button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aba === item.id}
              variant={aba === item.id ? 'default' : 'outline'}
              onClick={() => {
                setAba(item.id)
                setAviso('')
                setErro('')
              }}
            >
              {item.rotulo}
            </Button>
          ))}
        </div>
        <Button type="button" variant="ghost" onClick={sair}>
          Sair
        </Button>
      </div>

      {erro ? <Aviso>{erro}</Aviso> : null}
      {aviso ? <p className="text-sm text-muted-foreground">{aviso}</p> : null}

      {aba === 'agenda' ? (
        <AgendaLista
          agenda={agenda}
          onConcluir={async (id) => {
            const resultado = await concluirReserva(id)
            if (!resultado.ok) {
              setErro(resultado.mensagem)
              return
            }
            setErro('')
            await carregar()
          }}
        />
      ) : null}

      {aba === 'clientes' ? <HistoricoClientes agenda={agenda} /> : null}

      {aba === 'servicos' ? (
        <FormServico
          servicos={servicos}
          onSalvar={async (dados) => {
            const resultado = await salvarServicoAdmin(dados)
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
      ) : null}

      {aba === 'profissionais' ? (
        <FormProfissional
          profissionais={profissionais}
          onSalvar={async (dados) => {
            const resultado = await salvarProfissionalAdmin(dados)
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
            const resultado = await excluirProfissionalAdmin(id)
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
      ) : null}

      {aba === 'expediente' && expediente ? (
        <FormExpediente
          expediente={expediente}
          onChange={setExpediente}
          onSalvar={async () => {
            const resultado = await salvarExpedienteAdmin(expediente)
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
      ) : null}

      {aba === 'contato' ? (
        <form
          className="flex flex-col gap-3 rounded-xl border border-border p-4"
          onSubmit={async (event) => {
            event.preventDefault()
            const resultado = await salvarTelefoneContatoAdmin(telefoneContato)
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
          <h2 className="font-medium">Telefone de contato da barbearia</h2>
          <p className="text-xs text-muted-foreground">
            Número exibido na tela inicial. Apenas o administrador pode alterar este contato.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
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
      ) : null}
    </Pagina>
  )
}

function AgendaLista({
  agenda,
  onConcluir,
}: {
  agenda: AgendamentoDetalhado[]
  onConcluir: (id: string) => void
}) {
  const [aliquotaTexto, setAliquotaTexto] = useState('6')

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(CHAVE_ALIQUOTA_IMPOSTO)
      if (salvo !== null) setAliquotaTexto(salvo)
    } catch {
      // ignora erro de leitura
    }
  }, [])

  function atualizarAliquota(valor: string) {
    setAliquotaTexto(valor)
    try {
      window.localStorage.setItem(CHAVE_ALIQUOTA_IMPOSTO, valor)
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

  if (agenda.length === 0) {
    return <p className="text-sm text-muted-foreground">A agenda ainda está vazia.</p>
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

      <div className="flex flex-col gap-3">
        {agenda.map((item) => (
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
              <Button type="button" className="mt-3" onClick={() => onConcluir(item.id)}>
                Concluir atendimento
              </Button>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  )
}

function HistoricoClientes({ agenda }: { agenda: AgendamentoDetalhado[] }) {
  const [busca, setBusca] = useState('')
  const [diasTexto, setDiasTexto] = useState('15')

  useEffect(() => {
    try {
      const salvo = window.localStorage.getItem(CHAVE_DIAS_RETORNO)
      if (salvo !== null) setDiasTexto(salvo)
    } catch {
      // ignora erro de leitura
    }
  }, [])

  function atualizarDias(valor: string) {
    setDiasTexto(valor)
    try {
      window.localStorage.setItem(CHAVE_DIAS_RETORNO, valor)
    } catch {
      // ignora erro de escrita
    }
  }

  const diasNumero = Number(diasTexto)
  const diasValidos = Number.isFinite(diasNumero) && diasNumero >= 1 ? Math.round(diasNumero) : 15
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
        <p className="text-sm text-muted-foreground">
          {todosClientes.length === 0
            ? 'Nenhum cliente registrado ainda.'
            : 'Nenhum cliente encontrado para essa busca.'}
        </p>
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

                <a
                  href={gerarLinkWhatsapp(cliente)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Enviar WhatsApp</span>
                </a>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-2xl">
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
