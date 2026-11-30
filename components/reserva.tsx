'use client'

import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Aviso, Opcao, Pagina, classeCampo } from '@/components/ui-app'
import type { AgendamentoDetalhado, Profissional, Servico } from '@/models/tipos'
import { confirmarAgendamento, horariosDisponiveis } from '@/services/agenda'
import { listarProfissionaisAtivos } from '@/services/profissionais'
import { listarServicosAtivos } from '@/services/servicos'
import { formatarData, formatarPreco } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'

type Passo = 'servico' | 'profissional' | 'horario' | 'dados' | 'pronto'

export function Reserva() {
  const [pronto, setPronto] = useState(false)
  const [servicos, setServicos] = useState<Servico[]>([])
  const [profissionais, setProfissionais] = useState<Profissional[]>([])
  const [passo, setPasso] = useState<Passo>('servico')
  const [servicoId, setServicoId] = useState('')
  const [profissionalId, setProfissionalId] = useState('')
  const [data, setData] = useState('')
  const [horario, setHorario] = useState('')
  const [horarios, setHorarios] = useState<string[]>([])
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [erro, setErro] = useState('')
  const [confirmado, setConfirmado] = useState<AgendamentoDetalhado | null>(null)

  useEffect(() => {
    setServicos(listarServicosAtivos())
    setProfissionais(listarProfissionaisAtivos())
    setPronto(true)
  }, [])

  const servico = servicos.find((item) => item.id === servicoId)
  const profissional = profissionais.find((item) => item.id === profissionalId)
  const hoje = new Date()
  const dataMinima = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`

  function escolherServico(id: string) {
    setServicoId(id)
    setHorario('')
    setErro('')
    setPasso('profissional')
  }

  function escolherProfissional(id: string) {
    setProfissionalId(id)
    setHorario('')
    setErro('')
    setPasso('horario')
  }

  function atualizarData(valor: string) {
    setData(valor)
    setHorario('')
    setErro('')
    if (!valor || !servicoId || !profissionalId) {
      setHorarios([])
      return
    }
    setHorarios(horariosDisponiveis(servicoId, profissionalId, valor))
  }

  function confirmar(event: React.FormEvent) {
    event.preventDefault()
    const resultado = confirmarAgendamento({
      servicoId,
      profissionalId,
      data,
      horario,
      clienteNome: nome,
      telefone,
      observacoes,
    })
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      if (data) setHorarios(horariosDisponiveis(servicoId, profissionalId, data))
      return
    }
    setConfirmado(resultado.valor)
    setPasso('pronto')
    setErro('')
  }

  function novaReserva() {
    setPasso('servico')
    setServicoId('')
    setProfissionalId('')
    setData('')
    setHorario('')
    setHorarios([])
    setNome('')
    setTelefone('')
    setObservacoes('')
    setConfirmado(null)
    setServicos(listarServicosAtivos())
    setProfissionais(listarProfissionaisAtivos())
  }

  if (!pronto) {
    return (
      <Pagina titulo="Agendar horário">
        <p className="text-sm text-muted-foreground">Carregando a barbearia…</p>
      </Pagina>
    )
  }

  if (passo === 'pronto' && confirmado) {
    return (
      <Pagina titulo="Horário confirmado" descricao="A reserva ficou registrada nesta agenda.">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="font-medium">{confirmado.servicoNome}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {confirmado.profissionalNome} · {formatarData(confirmado.data)} · {confirmado.horario}
          </p>
          <p className="mt-3 text-sm">
            {confirmado.clienteNome} · {formatarTelefone(confirmado.telefone)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Status: {confirmado.status}</p>
        </div>
        <Button type="button" onClick={novaReserva}>
          Fazer outra reserva
        </Button>
      </Pagina>
    )
  }

  return (
    <Pagina
      titulo="Agendar horário"
      descricao="Escolha o serviço, o profissional e um horário livre."
    >
      {passo !== 'servico' ? (
        <button
          type="button"
          className="self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
          onClick={() => {
            setErro('')
            if (passo === 'profissional') setPasso('servico')
            if (passo === 'horario') setPasso('profissional')
            if (passo === 'dados') setPasso('horario')
          }}
        >
          Voltar
        </button>
      ) : null}

      {erro ? <Aviso>{erro}</Aviso> : null}

      {passo === 'servico' ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Serviço</h2>
          {servicos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum serviço ativo no momento.</p>
          ) : (
            servicos.map((item) => (
              <Opcao
                key={item.id}
                titulo={item.nome}
                detalhe={`${item.duracaoMinutos} min · ${formatarPreco(item.preco)}`}
                selecionada={item.id === servicoId}
                onClick={() => escolherServico(item.id)}
              />
            ))
          )}
        </section>
      ) : null}

      {passo === 'profissional' ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Profissional</h2>
          <p className="text-sm text-muted-foreground">{servico?.nome}</p>
          {profissionais.map((item) => (
            <Opcao
              key={item.id}
              titulo={item.nome}
              detalhe="Disponível para novas reservas"
              selecionada={item.id === profissionalId}
              onClick={() => escolherProfissional(item.id)}
            />
          ))}
        </section>
      ) : null}

      {passo === 'horario' ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Data e horário</h2>
          <p className="text-sm text-muted-foreground">
            {servico?.nome} com {profissional?.nome}. Duração de {servico?.duracaoMinutos} min.
          </p>
          <label className="flex flex-col gap-1 text-sm">
            Data
            <input
              className={classeCampo}
              type="date"
              min={dataMinima}
              value={data}
              onChange={(event) => atualizarData(event.target.value)}
            />
          </label>
          {data ? (
            horarios.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {horarios.map((item) => (
                  <Button
                    key={item}
                    type="button"
                    variant={item === horario ? 'default' : 'outline'}
                    onClick={() => {
                      setHorario(item)
                      setErro('')
                      setPasso('dados')
                    }}
                  >
                    {item}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Não há horário livre neste dia para esse serviço.
              </p>
            )
          ) : null}
        </section>
      ) : null}

      {passo === 'dados' ? (
        <form className="flex flex-col gap-3" onSubmit={confirmar}>
          <h2 className="text-sm font-medium">Seus dados</h2>
          <p className="text-sm text-muted-foreground">
            {servico?.nome} com {profissional?.nome}, {data ? formatarData(data) : data} às {horario}.
          </p>
          <label className="flex flex-col gap-1 text-sm">
            Nome
            <input
              className={classeCampo}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              autoComplete="name"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Telefone
            <input
              className={classeCampo}
              value={telefone}
              onChange={(event) => setTelefone(event.target.value)}
              inputMode="tel"
              autoComplete="tel"
              placeholder="(24) 99817-9981"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Observação
            <textarea
              className="min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              value={observacoes}
              onChange={(event) => setObservacoes(event.target.value)}
            />
          </label>
          <Button type="submit">Confirmar agendamento</Button>
        </form>
      ) : null}
    </Pagina>
  )
}
