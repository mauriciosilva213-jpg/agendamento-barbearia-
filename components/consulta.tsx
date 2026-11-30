'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Aviso, Pagina, classeCampo } from '@/components/ui-app'
import type { AgendamentoDetalhado } from '@/models/tipos'
import { buscarPorTelefone, cancelarAgendamento } from '@/services/agenda'
import { formatarData, formatarPreco, horarioJaPassou } from '@/utils/tempo'
import { formatarTelefone } from '@/utils/telefone'

export function Consulta() {
  const [telefone, setTelefone] = useState('')
  const [buscou, setBuscou] = useState(false)
  const [lista, setLista] = useState<AgendamentoDetalhado[]>([])
  const [erro, setErro] = useState('')

  function buscar(event: React.FormEvent) {
    event.preventDefault()
    setErro('')
    setLista(buscarPorTelefone(telefone))
    setBuscou(true)
  }

  function cancelar(id: string) {
    const resultado = cancelarAgendamento(id)
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return
    }
    setErro('')
    setLista(buscarPorTelefone(telefone))
  }

  return (
    <Pagina titulo="Meus horários" descricao="Informe o telefone usado na reserva.">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={buscar}>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Telefone
          <input
            className={classeCampo}
            value={telefone}
            onChange={(event) => setTelefone(event.target.value)}
            inputMode="tel"
            placeholder="(24) 99817-9981"
            required
          />
        </label>
        <Button type="submit" className="sm:self-end">
          Consultar
        </Button>
      </form>

      {erro ? <Aviso>{erro}</Aviso> : null}

      {buscou && lista.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum agendamento com esse telefone.</p>
      ) : null}

      <div className="flex flex-col gap-3">
        {lista.map((item) => {
          const podeCancelar = item.status === 'Agendado' && !horarioJaPassou(item.data, item.horario)
          return (
            <article key={item.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-medium">{item.servicoNome}</h2>
                <span className="text-sm text-muted-foreground">{item.status}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {item.profissionalNome} · {formatarData(item.data)} · {item.horario}
              </p>
              <p className="mt-2 text-sm">
                {item.clienteNome} · {formatarTelefone(item.telefone)} · {formatarPreco(item.preco)}
              </p>
              {item.observacoes ? <p className="mt-2 text-sm">{item.observacoes}</p> : null}
              {podeCancelar ? (
                <Button
                  type="button"
                  variant="destructive"
                  className="mt-3"
                  onClick={() => cancelar(item.id)}
                >
                  Cancelar horário
                </Button>
              ) : null}
            </article>
          )
        })}
      </div>
    </Pagina>
  )
}
