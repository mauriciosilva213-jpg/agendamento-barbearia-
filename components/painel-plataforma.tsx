'use client'

import Link from 'next/link'
import { useState } from 'react'

import {
  carregarAuditoriaPlataforma,
  carregarBarbeariasPlataforma,
  criarBarbeariaPlataforma,
  entrarPlataforma,
  sairPlataforma,
} from '@/app/acoes'
import { GestaoBarbearia } from '@/components/gestao-barbearia-plataforma'
import { Button } from '@/components/ui/button'
import { Aviso, Pagina, classeCampo } from '@/components/ui-app'
import { INTERVALO_MINUTOS, ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import { rotasDaBarbearia } from '@/lib/tenant'
import type {
  Barbearia,
  Configuracao,
  DiaSemana,
  RegistroAuditoriaPlataforma,
} from '@/models/tipos'

interface ServicoForm {
  nome: string
  duracaoMinutos: string
  preco: string
}

interface ProfissionalForm {
  nome: string
}

function expedientePadraoPiloto(): Configuracao['expediente'] {
  return {
    segunda: { aberto: true, inicio: '09:00', fim: '19:00' },
    terca: { aberto: true, inicio: '09:00', fim: '19:00' },
    quarta: { aberto: true, inicio: '09:00', fim: '19:00' },
    quinta: { aberto: true, inicio: '09:00', fim: '19:00' },
    sexta: { aberto: true, inicio: '09:00', fim: '19:00' },
    sabado: { aberto: true, inicio: '09:00', fim: '17:00' },
    domingo: { aberto: false, inicio: null, fim: null },
  }
}

function sugerirSlug(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

const ROTULO_ACAO_AUDITORIA: Record<RegistroAuditoriaPlataforma['acao'], string> = {
  barbearia_criada: 'Barbearia criada',
  barbearia_editada: 'Dados editados',
  barbearia_ativada: 'Barbearia ativada',
  barbearia_desativada: 'Barbearia desativada',
  admin_senha_redefinida: 'Senha de admin redefinida',
}

export function PainelPlataforma({
  configuradaInicial,
  atorInicial,
  barbeariasIniciais,
  auditoriaInicial,
}: {
  configuradaInicial: boolean
  atorInicial: string | null
  barbeariasIniciais: Barbearia[]
  auditoriaInicial: RegistroAuditoriaPlataforma[]
}) {
  const [configurada] = useState(configuradaInicial)
  const [ator, setAtor] = useState<string | null>(atorInicial)
  const [entrou, setEntrou] = useState(Boolean(atorInicial))
  const [identificador, setIdentificador] = useState('')
  const [chave, setChave] = useState('')
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)

  const [barbearias, setBarbearias] = useState<Barbearia[]>(barbeariasIniciais)
  const [auditoria, setAuditoria] = useState<RegistroAuditoriaPlataforma[]>(auditoriaInicial)
  const [gerenciandoId, setGerenciandoId] = useState<string | null>(null)
  const [criada, setCriada] = useState<Barbearia | null>(null)

  // Formulário de onboarding (sem herdar dados de demonstração)
  const [nome, setNome] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEditado, setSlugEditado] = useState(false)
  const [subtitulo, setSubtitulo] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [telefoneContato, setTelefoneContato] = useState('')
  const [endereco, setEndereco] = useState('')
  const [intervaloMinutos, setIntervaloMinutos] = useState(String(INTERVALO_MINUTOS))
  const [expediente, setExpediente] = useState<Configuracao['expediente']>(expedientePadraoPiloto)
  const [servicos, setServicos] = useState<ServicoForm[]>([
    { nome: '', duracaoMinutos: '30', preco: '' },
  ])
  const [profissionais, setProfissionais] = useState<ProfissionalForm[]>([{ nome: '' }])
  const [adminNome, setAdminNome] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminSenha, setAdminSenha] = useState('')

  async function carregarLista(): Promise<boolean> {
    const [resBarbearias, resAuditoria] = await Promise.all([
      carregarBarbeariasPlataforma(),
      carregarAuditoriaPlataforma(),
    ])
    if (!resBarbearias.ok) {
      setEntrou(false)
      setAtor(null)
      setErro(resBarbearias.mensagem)
      return false
    }
    setBarbearias(resBarbearias.valor)
    if (resAuditoria.ok) {
      setAuditoria(resAuditoria.valor)
    }
    return true
  }

  async function entrar(event: React.FormEvent) {
    event.preventDefault()
    setErro('')
    const resultado = await entrarPlataforma(identificador, chave)
    if (!resultado.ok) {
      setErro(resultado.mensagem)
      return
    }
    setChave('')
    setAtor(resultado.valor.ator)
    setEntrou(true)
    await carregarLista()
  }

  async function sair() {
    await sairPlataforma()
    setEntrou(false)
    setAtor(null)
    setBarbearias([])
    setAuditoria([])
    setCriada(null)
    setAviso('')
    setErro('')
  }

  function atualizarDia(
    dia: DiaSemana,
    parcial: Partial<Configuracao['expediente'][DiaSemana]>,
  ) {
    setExpediente((atual) => ({
      ...atual,
      [dia]: { ...atual[dia], ...parcial },
    }))
  }

  async function enviarOnboarding(event: React.FormEvent) {
    event.preventDefault()
    setErro('')
    setAviso('')
    setCriada(null)
    setEnviando(true)

    try {
      const resultado = await criarBarbeariaPlataforma({
        slug,
        nome,
        subtitulo: subtitulo.trim() || nome.trim(),
        logoUrl: logoUrl.trim() || null,
        telefoneContato,
        endereco,
        intervaloMinutos: Number(intervaloMinutos),
        expediente,
        servicos: servicos.map((s) => ({
          nome: s.nome,
          duracaoMinutos: Number(s.duracaoMinutos),
          preco: Number(s.preco.replace(',', '.')),
        })),
        profissionais: profissionais.map((p) => ({ nome: p.nome })),
        admin: {
          nome: adminNome,
          email: adminEmail,
          senha: adminSenha,
        },
      })

      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }

      setCriada(resultado.valor)
      setAviso(`Barbearia "${resultado.valor.nome}" criada com sucesso para piloto (notificações desativadas).`)
      setNome('')
      setSlug('')
      setSlugEditado(false)
      setSubtitulo('')
      setLogoUrl('')
      setTelefoneContato('')
      setEndereco('')
      setIntervaloMinutos(String(INTERVALO_MINUTOS))
      setExpediente(expedientePadraoPiloto())
      setServicos([{ nome: '', duracaoMinutos: '30', preco: '' }])
      setProfissionais([{ nome: '' }])
      setAdminNome('')
      setAdminEmail('')
      setAdminSenha('')
      await carregarLista()
    } finally {
      setEnviando(false)
    }
  }

  if (!configurada) {
    return (
      <Pagina
        titulo="Plataforma BarberGold"
        descricao="Gestão de barbearias e onboarding controlado."
      >
        <Aviso>
          Área da plataforma desabilitada neste ambiente. Configure PLATFORM_ADMIN_SECRET (mínimo 32
          caracteres) no servidor para liberar o acesso.
        </Aviso>
      </Pagina>
    )
  }

  if (!entrou) {
    return (
      <Pagina
        titulo="Plataforma BarberGold"
        descricao="Acesso restrito ao administrador da plataforma."
      >
        <form className="flex flex-col gap-3" onSubmit={entrar}>
          <label className="flex flex-col gap-1 text-sm">
            Seu e-mail ou identificação (para auditoria)
            <input
              className={classeCampo}
              type="text"
              placeholder="ex.: mauricio@barbergold.com"
              value={identificador}
              onChange={(event) => setIdentificador(event.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Chave do administrador da plataforma
            <input
              className={classeCampo}
              type="password"
              value={chave}
              onChange={(event) => setChave(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {erro ? <Aviso>{erro}</Aviso> : null}
          <Button type="submit">Entrar na plataforma</Button>
        </form>
      </Pagina>
    )
  }

  return (
    <Pagina
      titulo="Plataforma BarberGold · Onboarding"
      descricao="Cadastro controlado de barbearias reais para piloto. Novas barbearias nascem ativas, sem dados de demonstração e com notificações desativadas."
      larga
    >
      <div className="flex justify-end">
        <Button type="button" variant="ghost" onClick={sair}>
          Sair da plataforma
        </Button>
      </div>

      {erro ? <Aviso>{erro}</Aviso> : null}
      {aviso ? <p className="text-sm text-emerald-400">{aviso}</p> : null}

      {criada ? (
        <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
          <p className="font-medium">Links prontos para {criada.nome}:</p>
          <div className="flex flex-wrap gap-3">
            <Link className="underline" href={rotasDaBarbearia(criada.slug).inicio}>
              Início ({rotasDaBarbearia(criada.slug).inicio})
            </Link>
            <Link className="underline" href={rotasDaBarbearia(criada.slug).agendar}>
              Agendar ({rotasDaBarbearia(criada.slug).agendar})
            </Link>
            <Link className="underline" href={rotasDaBarbearia(criada.slug).admin}>
              Admin ({rotasDaBarbearia(criada.slug).admin})
            </Link>
          </div>
        </div>
      ) : null}

      <section className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <h2 className="font-medium">Barbearias cadastradas ({barbearias.length})</h2>
        <div className="flex flex-col gap-2">
          {barbearias.map((item) => {
            const rotas = rotasDaBarbearia(item.slug)
            const gerenciando = gerenciandoId === item.id
            return (
              <div key={item.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                  <div>
                    <span className="font-medium">{item.nome}</span>{' '}
                    <span className="text-xs text-muted-foreground">({rotas.inicio})</span>
                    {item.ativa ? null : <span className="ml-2 text-xs text-red-400">desativada</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{item.ficticia ? 'Demo fictícia' : 'Real'}</span>
                    <span>·</span>
                    <span>{item.notificacoesAtivas ? 'Notificações ON' : 'Notificações OFF'}</span>
                    <span>·</span>
                    <Link className="underline" href={rotas.admin}>
                      Admin
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setGerenciandoId(gerenciando ? null : item.id)}
                    >
                      {gerenciando ? 'Fechar' : 'Gerenciar'}
                    </Button>
                  </div>
                </div>
                {gerenciando ? (
                  <GestaoBarbearia barbeariaId={item.id} onMudou={carregarLista} />
                ) : null}
              </div>
            )
          })}
        </div>
      </section>

      <form
        className="flex flex-col gap-5 rounded-xl border border-border p-4"
        onSubmit={enviarOnboarding}
      >
        <div>
          <h2 className="font-medium">Cadastrar nova barbearia piloto</h2>
          <p className="text-xs text-muted-foreground">
            Todos os dados abaixo pertencem exclusivamente à nova barbearia. Lembretes WhatsApp
            permanecem desativados até liberação explícita.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Nome da barbearia
            <input
              className={classeCampo}
              value={nome}
              onChange={(event) => {
                const proximo = event.target.value
                setNome(proximo)
                if (!slugEditado) setSlug(sugerirSlug(proximo))
              }}
              placeholder="Ex.: Barbearia Central"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Slug único (rota /b/{slug || 'slug'})
            <input
              className={classeCampo}
              value={slug}
              onChange={(event) => {
                setSlugEditado(true)
                setSlug(event.target.value.toLowerCase())
              }}
              placeholder="barbearia-central"
              pattern="[a-z0-9-]{3,60}"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Subtítulo (opcional)
            <input
              className={classeCampo}
              value={subtitulo}
              onChange={(event) => setSubtitulo(event.target.value)}
              placeholder="Ex.: Barbearia · Central"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            URL do logotipo (opcional)
            <input
              className={classeCampo}
              value={logoUrl}
              onChange={(event) => setLogoUrl(event.target.value)}
              placeholder="/logo.png ou https://..."
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Telefone de contato
            <input
              className={classeCampo}
              type="tel"
              value={telefoneContato}
              onChange={(event) => setTelefoneContato(event.target.value)}
              placeholder="+55 24 99999-0000"
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Intervalo da agenda (minutos)
            <input
              className={classeCampo}
              type="number"
              min={10}
              max={120}
              value={intervaloMinutos}
              onChange={(event) => setIntervaloMinutos(event.target.value)}
              required
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-sm">
          Endereço completo
          <input
            className={classeCampo}
            value={endereco}
            onChange={(event) => setEndereco(event.target.value)}
            placeholder="Rua, número, bairro, cidade, estado, CEP"
            required
          />
        </label>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Expediente semanal</h3>
          <div className="flex flex-col gap-2">
            {ORDEM_DIAS.map((dia) => {
              const bloco = expediente[dia]
              return (
                <div
                  key={dia}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <label className="flex w-36 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={bloco.aberto}
                      onChange={(event) =>
                        atualizarDia(dia, {
                          aberto: event.target.checked,
                          inicio: event.target.checked ? bloco.inicio || '09:00' : null,
                          fim: event.target.checked ? bloco.fim || '19:00' : null,
                        })
                      }
                    />
                    <span>{ROTULO_DIA[dia]}</span>
                  </label>
                  {bloco.aberto ? (
                    <>
                      <input
                        className={classeCampo}
                        type="time"
                        value={bloco.inicio ?? '09:00'}
                        onChange={(event) => atualizarDia(dia, { inicio: event.target.value })}
                        required
                      />
                      <span>até</span>
                      <input
                        className={classeCampo}
                        type="time"
                        value={bloco.fim ?? '19:00'}
                        onChange={(event) => atualizarDia(dia, { fim: event.target.value })}
                        required
                      />
                    </>
                  ) : (
                    <span className="text-xs text-muted-foreground">Fechado</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Catálogo inicial · Serviços</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setServicos((atual) => [...atual, { nome: '', duracaoMinutos: '30', preco: '' }])
              }
            >
              Adicionar serviço
            </Button>
          </div>
          {servicos.map((item, indice) => (
            <div key={indice} className="grid gap-2 sm:grid-cols-[1fr_110px_110px_auto]">
              <input
                className={classeCampo}
                placeholder="Nome do serviço"
                value={item.nome}
                onChange={(event) =>
                  setServicos((atual) =>
                    atual.map((s, i) => (i === indice ? { ...s, nome: event.target.value } : s)),
                  )
                }
                required
              />
              <input
                className={classeCampo}
                type="number"
                min={15}
                max={240}
                placeholder="Min"
                value={item.duracaoMinutos}
                onChange={(event) =>
                  setServicos((atual) =>
                    atual.map((s, i) =>
                      i === indice ? { ...s, duracaoMinutos: event.target.value } : s,
                    ),
                  )
                }
                required
              />
              <input
                className={classeCampo}
                placeholder="Preço"
                value={item.preco}
                onChange={(event) =>
                  setServicos((atual) =>
                    atual.map((s, i) => (i === indice ? { ...s, preco: event.target.value } : s)),
                  )
                }
                required
              />
              {servicos.length > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setServicos((atual) => atual.filter((_, i) => i !== indice))}
                >
                  Remover
                </Button>
              ) : null}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Catálogo inicial · Profissionais</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setProfissionais((atual) => [...atual, { nome: '' }])}
            >
              Adicionar profissional
            </Button>
          </div>
          {profissionais.map((item, indice) => (
            <div key={indice} className="flex gap-2">
              <input
                className={`${classeCampo} flex-1`}
                placeholder="Nome do profissional"
                value={item.nome}
                onChange={(event) =>
                  setProfissionais((atual) =>
                    atual.map((p, i) => (i === indice ? { nome: event.target.value } : p)),
                  )
                }
                required
              />
              {profissionais.length > 1 ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setProfissionais((atual) => atual.filter((_, i) => i !== indice))}
                >
                  Remover
                </Button>
              ) : null}
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Primeiro administrador (papel: dono)</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              className={classeCampo}
              placeholder="Nome completo"
              value={adminNome}
              onChange={(event) => setAdminNome(event.target.value)}
              required
            />
            <input
              className={classeCampo}
              type="email"
              placeholder="email@barbearia.com"
              value={adminEmail}
              onChange={(event) => setAdminEmail(event.target.value)}
              required
            />
            <input
              className={classeCampo}
              type="password"
              minLength={8}
              placeholder="Senha inicial (mín. 8)"
              value={adminSenha}
              onChange={(event) => setAdminSenha(event.target.value)}
              required
            />
          </div>
        </div>

        <Button type="submit" disabled={enviando}>
          {enviando ? 'Cadastrando barbearia...' : 'Cadastrar barbearia piloto'}
        </Button>
      </form>

      {/* Histórico de auditoria da plataforma */}
      <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Auditoria da plataforma</h2>
            <p className="text-xs text-muted-foreground">
              Operador atual: {ator ?? 'desconhecido'}. Registra quem executou, qual barbearia e
              quando (sem senhas, hashes ou chaves).
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void carregarLista()}>
            Atualizar
          </Button>
        </div>

        {auditoria.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma ação registrada ainda. Se a migration local de auditoria ainda não foi aplicada,
            os eventos ainda não estão sendo gravados.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {auditoria.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-0.5 rounded-lg border border-border bg-background/60 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-heading font-semibold text-primary">
                    {ROTULO_ACAO_AUDITORIA[item.acao] ?? item.acao}
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(item.criadoEm).toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-muted-foreground">
                  <span>Ator: {item.ator}</span>
                  <span>Barbearia: {item.barbeariaId}</span>
                </div>
                {item.detalhes ? <p className="text-foreground/90">{item.detalhes}</p> : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </Pagina>
  )
}
