'use client'

import {
  Monitor,
  MoreVertical,
  Plus,
  Search,
  Shield,
  UserRoundPlus,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  criarUsuarioAcessoAdmin,
  listarUsuariosAcessoAdmin,
} from '@/app/acoes'
import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import type { PapelAdmin, Profissional, UsuarioAdminPublico } from '@/models/tipos'
import {
  gravarPreferenciasEquipe,
  iniciaisNome,
  lerPreferenciasEquipe,
  type AcessoColaborador,
  type MetadadosProfissional,
  type PreferenciasEquipe,
} from '@/utils/equipe'
import { mensagemLimiteProfissionais } from '@/utils/planos-assinatura'
import { PAPEIS_ADMIN_OPCOES, rotuloPapelAdmin } from '@/utils/permissoes-painel'
import { formatarTelefone } from '@/utils/telefone'

type DadosSalvar = { id?: string; nome: string; ativo: boolean }

export function EquipePainel({
  barbeariaId,
  barbeariaSlug,
  profissionais,
  onSalvar,
  onExcluir,
  maxProfissionais = Number.POSITIVE_INFINITY,
  planoNome = null,
  onUpgrade,
  onOrganizarAgenda,
}: {
  barbeariaId: string
  barbeariaSlug: string
  profissionais: Profissional[]
  onSalvar: (dados: DadosSalvar) => Promise<boolean>
  onExcluir: (id: string) => Promise<boolean>
  maxProfissionais?: number
  planoNome?: string | null
  onUpgrade?: () => void
  onOrganizarAgenda?: () => void
}) {
  const csvRef = useRef<HTMLInputElement>(null)
  const [prefs, setPrefs] = useState<PreferenciasEquipe>(() => lerPreferenciasEquipe(barbeariaId))
  const [busca, setBusca] = useState('')
  const [aviso, setAviso] = useState('')
  const [formAberto, setFormAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<string | undefined>()
  const [nome, setNome] = useState('')
  const [ativo, setAtivo] = useState(true)
  const [especialidade, setEspecialidade] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [admissao, setAdmissao] = useState('')
  const [acesso, setAcesso] = useState<AcessoColaborador>('sem-acesso')
  const [menuId, setMenuId] = useState<string | null>(null)
  const [paraExcluir, setParaExcluir] = useState<Profissional | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [formGestorAberto, setFormGestorAberto] = useState(false)
  const [gestorNome, setGestorNome] = useState('')
  const [gestorEmail, setGestorEmail] = useState('')
  const [gestorSenha, setGestorSenha] = useState('')
  const [gestorPapel, setGestorPapel] = useState<PapelAdmin>('recepcao')
  const [gestorProfissionalId, setGestorProfissionalId] = useState('')
  const [usuariosAcesso, setUsuariosAcesso] = useState<UsuarioAdminPublico[]>([])
  const [salvandoAcesso, setSalvandoAcesso] = useState(false)

  async function carregarUsuariosAcesso() {
    const resultado = await listarUsuariosAcessoAdmin(barbeariaSlug)
    if (resultado.ok) setUsuariosAcesso(resultado.valor)
  }

  useEffect(() => {
    setPrefs(lerPreferenciasEquipe(barbeariaId))
    void carregarUsuariosAcesso()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barbeariaId, barbeariaSlug])

  const noLimite =
    Number.isFinite(maxProfissionais) && profissionais.length >= maxProfissionais
  const bloqueadoNovo = !editandoId && noLimite

  function persistirPrefs(proximas: PreferenciasEquipe) {
    setPrefs(proximas)
    gravarPreferenciasEquipe(barbeariaId, proximas)
  }

  const profissionaisVisiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return profissionais.filter((profissional) => {
      if (!prefs.mostrarInativos && !profissional.ativo) return false
      if (!termo) return true
      const meta = prefs.metadados[profissional.id]
      const campos = [
        profissional.nome,
        meta?.email,
        meta?.especialidade,
        meta?.telefone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return campos.includes(termo)
    })
  }, [busca, prefs.metadados, prefs.mostrarInativos, profissionais])

  const totalAtivos = profissionais.filter((item) => item.ativo).length
  const totalGestores = usuariosAcesso.filter((item) => item.papel !== 'profissional').length

  function limparForm() {
    setEditandoId(undefined)
    setNome('')
    setAtivo(true)
    setEspecialidade('')
    setEmail('')
    setTelefone('')
    setAdmissao('')
    setAcesso('sem-acesso')
  }

  function abrirNovo() {
    if (bloqueadoNovo) {
      setAviso(mensagemLimiteProfissionais(maxProfissionais, planoNome))
      setFormAberto(false)
      return
    }
    limparForm()
    setFormAberto(true)
    setMenuId(null)
  }

  function abrirEdicao(profissional: Profissional) {
    const meta = prefs.metadados[profissional.id] ?? {}
    setEditandoId(profissional.id)
    setNome(profissional.nome)
    setAtivo(profissional.ativo)
    setEspecialidade(meta.especialidade ?? '')
    setEmail(meta.email ?? '')
    setTelefone(meta.telefone ?? '')
    setAdmissao(meta.admissao ?? '')
    setAcesso(meta.acesso ?? 'sem-acesso')
    setFormAberto(true)
    setMenuId(null)
  }

  async function salvarProfissional() {
    if (bloqueadoNovo) return
    const salvou = await onSalvar({ id: editandoId, nome, ativo })
    if (!salvou) return

    const idMeta = editandoId ?? profissionais.find((item) => item.nome.trim() === nome.trim())?.id
    // Após criar, o id novo vem do reload; gravamos meta pelo nome se ainda não houver id.
    const meta: MetadadosProfissional = {
      especialidade: especialidade.trim() || undefined,
      email: email.trim() || undefined,
      telefone: telefone.trim() || undefined,
      admissao: admissao.trim() || undefined,
      acesso,
    }

    if (idMeta) {
      persistirPrefs({
        ...prefs,
        metadados: { ...prefs.metadados, [idMeta]: meta },
      })
    } else {
      // Guarda temporário por nome até o próximo efeito sincronizar
      const chaveTemp = `nome:${nome.trim().toLowerCase()}`
      persistirPrefs({
        ...prefs,
        metadados: { ...prefs.metadados, [chaveTemp]: meta },
      })
    }

    setFormAberto(false)
    limparForm()
    setAviso(editandoId ? 'Profissional atualizado.' : 'Profissional adicionado.')
  }

  // Associa metadados salvos por nome ao id real após reload
  useEffect(() => {
    let mudou = false
    const metadados = { ...prefs.metadados }
    for (const profissional of profissionais) {
      const chaveTemp = `nome:${profissional.nome.trim().toLowerCase()}`
      if (metadados[chaveTemp] && !metadados[profissional.id]) {
        metadados[profissional.id] = metadados[chaveTemp]
        delete metadados[chaveTemp]
        mudou = true
      }
    }
    if (mudou) persistirPrefs({ ...prefs, metadados })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profissionais])

  async function alternarAtivo(profissional: Profissional) {
    const salvou = await onSalvar({
      id: profissional.id,
      nome: profissional.nome,
      ativo: !profissional.ativo,
    })
    if (salvou) setAviso(profissional.ativo ? 'Profissional desativado.' : 'Profissional ativado.')
  }

  async function confirmarExclusao() {
    if (!paraExcluir) return
    setExcluindo(true)
    try {
      const excluiu = await onExcluir(paraExcluir.id)
      if (excluiu) {
        const metadados = { ...prefs.metadados }
        delete metadados[paraExcluir.id]
        persistirPrefs({ ...prefs, metadados })
        if (editandoId === paraExcluir.id) {
          limparForm()
          setFormAberto(false)
        }
        setAviso('Profissional excluído.')
      }
    } finally {
      setExcluindo(false)
      setParaExcluir(null)
      setMenuId(null)
    }
  }

  function exportarCsv() {
    if (profissionais.length === 0) {
      setAviso('Não há profissionais para exportar.')
      return
    }
    const linhas = [
      ['Nome', 'Ativo', 'Especialidade', 'Email', 'Telefone', 'Admissao', 'Acesso'].join(';'),
      ...profissionais.map((profissional) => {
        const meta = prefs.metadados[profissional.id] ?? {}
        return [
          profissional.nome,
          profissional.ativo ? 'sim' : 'nao',
          meta.especialidade ?? '',
          meta.email ?? '',
          meta.telefone ?? '',
          meta.admissao ?? '',
          meta.acesso ?? 'sem-acesso',
        ].join(';')
      }),
    ]
    const blob = new Blob([`\uFEFF${linhas.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'equipe-profissionais.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setAviso('CSV da equipe exportado.')
  }

  async function importarCsv(arquivo: File | null) {
    if (!arquivo) return
    const texto = await arquivo.text()
    const linhas = texto
      .split(/\r?\n/)
      .map((linha) => linha.trim())
      .filter(Boolean)
    if (linhas.length <= 1) {
      setAviso('CSV sem linhas de profissionais.')
      return
    }
    let criados = 0
    for (const linha of linhas.slice(1)) {
      if (Number.isFinite(maxProfissionais) && profissionais.length + criados >= maxProfissionais) {
        break
      }
      const cols = linha.split(';').map((c) => c.trim())
      const nomeLinha = cols[0]
      if (!nomeLinha || nomeLinha.toLowerCase() === 'nome') continue
      const ativoLinha = (cols[1] ?? 'sim').toLowerCase() !== 'nao'
      const salvou = await onSalvar({ nome: nomeLinha, ativo: ativoLinha })
      if (!salvou) continue
      criados += 1
      const chaveTemp = `nome:${nomeLinha.toLowerCase()}`
      const meta: MetadadosProfissional = {
        especialidade: cols[2] || undefined,
        email: cols[3] || undefined,
        telefone: cols[4] || undefined,
        admissao: cols[5] || undefined,
        acesso: (cols[6] as AcessoColaborador) || 'sem-acesso',
      }
      const atuais = lerPreferenciasEquipe(barbeariaId)
      gravarPreferenciasEquipe(barbeariaId, {
        ...atuais,
        metadados: { ...atuais.metadados, [chaveTemp]: meta },
      })
    }
    setPrefs(lerPreferenciasEquipe(barbeariaId))
    setAviso(criados > 0 ? `${criados} profissional(is) importado(s).` : 'Nenhum profissional importado.')
  }

  async function salvarGestor() {
    const nomeOk = gestorNome.trim()
    if (!nomeOk) {
      setAviso('Informe o nome do usuário.')
      return
    }
    if (!gestorEmail.trim() || !gestorSenha.trim()) {
      setAviso('Informe e-mail e senha para o acesso ao painel.')
      return
    }
    setSalvandoAcesso(true)
    try {
      const resultado = await criarUsuarioAcessoAdmin(
        {
          nome: nomeOk,
          email: gestorEmail,
          senha: gestorSenha,
          papel: gestorPapel,
          profissionalId: gestorPapel === 'profissional' ? gestorProfissionalId : null,
        },
        barbeariaSlug,
      )
      if (!resultado.ok) {
        setAviso(resultado.mensagem)
        return
      }
      await carregarUsuariosAcesso()
      setFormGestorAberto(false)
      setGestorNome('')
      setGestorEmail('')
      setGestorSenha('')
      setGestorPapel('recepcao')
      setGestorProfissionalId('')
      setAviso(`Acesso de ${rotuloPapelAdmin(resultado.valor.papel)} criado para ${resultado.valor.nome}.`)
    } finally {
      setSalvandoAcesso(false)
    }
  }

  function rotuloAcesso(valor: AcessoColaborador | undefined) {
    if (valor === 'ativo') return 'Ativo'
    if (valor === 'pendente') return 'Pendente'
    return 'Sem acesso'
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">Equipe</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground">
              <Users className="h-3.5 w-3.5 text-brand-gold" aria-hidden="true" />
              {totalAtivos} profissional{totalAtivos === 1 ? '' : 'is'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              {totalGestores} gestor{totalGestores === 1 ? '' : 'es'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setAviso('Acessos do telão serão liberados em breve neste painel.')}
          >
            <Monitor className="h-4 w-4" />
            Acessos telão
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setGestorPapel('recepcao')
              setGestorProfissionalId('')
              setFormGestorAberto(true)
            }}
          >
            <UserRoundPlus className="h-4 w-4" />
            Criar acesso
          </Button>
        </div>
      </header>

      {aviso ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
        >
          {aviso}
        </p>
      ) : null}

      {noLimite && !editandoId ? (
        <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm text-muted-foreground">
          <p>{mensagemLimiteProfissionais(maxProfissionais, planoNome)}</p>
          {onUpgrade ? (
            <Button type="button" className="mt-3" onClick={onUpgrade}>
              Ver planos
            </Button>
          ) : null}
        </div>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-4">
        <label className="relative block">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            className={cn(classeCampo, 'pl-9')}
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar por nome, email ou especialidade"
          />
        </label>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              persistirPrefs({ ...prefs, mostrarInativos: !prefs.mostrarInativos })
            }
          >
            {prefs.mostrarInativos ? 'Ocultar inativos' : 'Mostrar inativos'}
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onOrganizarAgenda}>
              Organizar agenda
            </Button>
            <input
              ref={csvRef}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => {
                void importarCsv(event.target.files?.[0] ?? null)
                event.target.value = ''
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => csvRef.current?.click()}>
              Importar CSV
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={exportarCsv}>
              Exportar CSV
            </Button>
            <Button type="button" size="sm" onClick={abrirNovo} disabled={bloqueadoNovo}>
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex min-w-0 items-start gap-3">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Restrições de acesso por colaborador
            </p>
            <p className="text-xs text-muted-foreground">
              Desligado por padrão. Ao ativar, você define o que cada pessoa pode ver e fazer.
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={prefs.restricoesAcesso}
          onClick={() =>
            persistirPrefs({ ...prefs, restricoesAcesso: !prefs.restricoesAcesso })
          }
          className={cn(
            'relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            prefs.restricoesAcesso ? 'bg-brand-gold' : 'bg-muted',
          )}
        >
          <span
            className={cn(
              'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
              prefs.restricoesAcesso && 'translate-x-5',
            )}
          />
        </button>
      </section>

      {formAberto ? (
        <section className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-3">
          <h3 className="font-heading text-sm font-semibold text-foreground sm:col-span-2 lg:col-span-3">
            {editandoId ? 'Editar profissional' : 'Novo profissional'}
          </h3>
          <label className="flex flex-col gap-1 text-sm sm:col-span-2 lg:col-span-1">
            Nome
            <input
              className={classeCampo}
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              required
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Especialidade
            <input
              className={classeCampo}
              value={especialidade}
              onChange={(event) => setEspecialidade(event.target.value)}
              placeholder="Ex.: Corte e barba"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            E-mail
            <input
              type="email"
              className={classeCampo}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Telefone
            <input
              type="tel"
              className={classeCampo}
              value={telefone}
              onChange={(event) => setTelefone(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Admissão
            <input
              type="date"
              className={classeCampo}
              value={admissao}
              onChange={(event) => setAdmissao(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Acesso
            <select
              className={classeCampo}
              value={acesso}
              onChange={(event) => setAcesso(event.target.value as AcessoColaborador)}
            >
              <option value="sem-acesso">Sem acesso</option>
              <option value="ativo">Ativo</option>
              <option value="pendente">Pendente</option>
            </select>
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(event) => setAtivo(event.target.checked)}
              className="size-4 rounded border-border"
            />
            Ativo para novas reservas
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-3">
            <Button type="button" onClick={() => void salvarProfissional()}>
              Salvar profissional
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFormAberto(false)
                limparForm()
              }}
            >
              Cancelar
            </Button>
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-base font-semibold text-foreground">Profissionais</h3>
          <p className="text-xs text-muted-foreground">
            {profissionaisVisiveis.length} registro{profissionaisVisiveis.length === 1 ? '' : 's'}
          </p>
        </div>

        {profissionaisVisiveis.length === 0 ? (
          <p className="mt-8 py-6 text-center text-sm text-muted-foreground">
            Nenhum profissional encontrado.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] tracking-wide text-muted-foreground uppercase">
                  <th className="px-2 py-2 font-semibold">Profissional</th>
                  <th className="px-2 py-2 font-semibold">Especialidade</th>
                  <th className="px-2 py-2 font-semibold">Email</th>
                  <th className="px-2 py-2 font-semibold">Telefone</th>
                  <th className="px-2 py-2 font-semibold">Admissão</th>
                  <th className="px-2 py-2 font-semibold">Acesso</th>
                  <th className="px-2 py-2 font-semibold">Ativo</th>
                  <th className="px-2 py-2 font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {profissionaisVisiveis.map((profissional) => {
                  const meta = prefs.metadados[profissional.id] ?? {}
                  const acessoAtual = meta.acesso ?? 'sem-acesso'
                  return (
                    <tr key={profissional.id} className="border-b border-border/60 last:border-0">
                      <td className="px-2 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-gold/15 text-xs font-bold text-brand-gold">
                            {iniciaisNome(profissional.nome)}
                          </span>
                          <button
                            type="button"
                            className="truncate font-medium text-foreground hover:text-brand-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            onClick={() => abrirEdicao(profissional)}
                          >
                            {profissional.nome}
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-muted-foreground">
                        {meta.especialidade?.trim() || '—'}
                      </td>
                      <td className="px-2 py-3 text-muted-foreground">{meta.email?.trim() || '—'}</td>
                      <td className="px-2 py-3 text-muted-foreground">
                        {meta.telefone?.trim()
                          ? formatarTelefone(meta.telefone)
                          : '—'}
                      </td>
                      <td className="px-2 py-3 text-muted-foreground">
                        {meta.admissao
                          ? new Date(`${meta.admissao}T12:00:00`).toLocaleDateString('pt-BR')
                          : '—'}
                      </td>
                      <td className="px-2 py-3">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2 py-0.5 text-xs font-semibold',
                            acessoAtual === 'ativo' && 'bg-emerald-500/15 text-emerald-400',
                            acessoAtual === 'pendente' && 'bg-amber-500/15 text-amber-300',
                            acessoAtual === 'sem-acesso' && 'bg-muted text-muted-foreground',
                          )}
                        >
                          {rotuloAcesso(acessoAtual)}
                        </span>
                      </td>
                      <td className="px-2 py-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={profissional.ativo}
                          aria-label={`Ativo: ${profissional.nome}`}
                          onClick={() => void alternarAtivo(profissional)}
                          className={cn(
                            'relative h-6 w-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            profissional.ativo ? 'bg-brand-gold' : 'bg-muted',
                          )}
                        >
                          <span
                            className={cn(
                              'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
                              profissional.ativo && 'translate-x-5',
                            )}
                          />
                        </button>
                      </td>
                      <td className="relative px-2 py-3">
                        <button
                          type="button"
                          aria-label={`Ações de ${profissional.nome}`}
                          onClick={() =>
                            setMenuId((atual) => (atual === profissional.id ? null : profissional.id))
                          }
                          className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                        {menuId === profissional.id ? (
                          <div className="absolute top-10 right-2 z-10 min-w-[9rem] rounded-lg border border-border bg-card p-1 shadow-lg">
                            <button
                              type="button"
                              className="block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted"
                              onClick={() => abrirEdicao(profissional)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="block w-full rounded-md px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/10"
                              onClick={() => {
                                setParaExcluir(profissional)
                                setMenuId(null)
                              }}
                            >
                              Excluir
                            </button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-heading text-base font-semibold text-foreground">
            Acessos ao painel
          </h3>
          <p className="text-xs text-muted-foreground">
            {usuariosAcesso.length} usuário{usuariosAcesso.length === 1 ? '' : 's'}
          </p>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Gestor, Recepção e Profissional com menus distintos.
        </p>

        {formGestorAberto ? (
          <div className="mt-4 grid gap-3 rounded-xl border border-border bg-surface-subtle p-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Nome
              <input
                className={classeCampo}
                value={gestorNome}
                onChange={(event) => setGestorNome(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Papel
              <select
                className={classeCampo}
                value={gestorPapel}
                onChange={(event) => {
                  const papel = event.target.value as PapelAdmin
                  setGestorPapel(papel)
                  if (papel !== 'profissional') setGestorProfissionalId('')
                }}
              >
                {PAPEIS_ADMIN_OPCOES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              E-mail
              <input
                type="email"
                className={classeCampo}
                value={gestorEmail}
                onChange={(event) => setGestorEmail(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Senha
              <input
                type="password"
                className={classeCampo}
                value={gestorSenha}
                onChange={(event) => setGestorSenha(event.target.value)}
                autoComplete="new-password"
              />
            </label>
            {gestorPapel === 'profissional' ? (
              <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                Profissional vinculado
                <select
                  className={classeCampo}
                  value={gestorProfissionalId}
                  onChange={(event) => setGestorProfissionalId(event.target.value)}
                >
                  <option value="">Selecione…</option>
                  {profissionais
                    .filter((item) => item.ativo)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nome}
                      </option>
                    ))}
                </select>
              </label>
            ) : null}
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button type="button" disabled={salvandoAcesso} onClick={() => void salvarGestor()}>
                {salvandoAcesso ? 'Salvando…' : 'Criar acesso'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setFormGestorAberto(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : null}

        {usuariosAcesso.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-subtle/60 px-4 py-8 text-center">
            <p className="font-heading text-sm font-semibold text-foreground">
              Nenhum acesso adicional
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Crie logins de Gestor, Recepção ou Profissional para dividir o painel.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setGestorPapel('dono')
                  setFormGestorAberto(true)
                }}
              >
                Criar gestor
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setGestorPapel('recepcao')
                  setFormGestorAberto(true)
                }}
              >
                Criar recepção
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setGestorPapel('profissional')
                  setFormGestorAberto(true)
                }}
              >
                Criar profissional
              </Button>
            </div>
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {usuariosAcesso.map((usuario) => {
              const vinculado =
                usuario.papel === 'profissional' && usuario.profissionalId
                  ? profissionais.find((item) => item.id === usuario.profissionalId)?.nome
                  : null
              return (
                <li
                  key={usuario.id}
                  className="flex flex-col gap-1 rounded-lg border border-border/70 bg-background/40 px-3 py-2.5 text-sm"
                >
                  <p className="font-medium text-foreground">{usuario.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {rotuloPapelAdmin(usuario.papel)}
                    {` · ${usuario.email}`}
                    {vinculado ? ` · agenda de ${vinculado}` : ''}
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </section>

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
                onClick={() => void confirmarExclusao()}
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
