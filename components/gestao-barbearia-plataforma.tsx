'use client'

import { useEffect, useState } from 'react'

import {
  carregarEdicaoBarbeariaPlataforma,
  definirAtivaBarbeariaPlataformaAcao,
  editarBarbeariaPlataforma,
  listarAdminsBarbeariaPlataforma,
  redefinirSenhaAdminPlataformaAcao,
} from '@/app/acoes'
import { Button } from '@/components/ui/button'
import { Aviso, classeCampo } from '@/components/ui-app'
import { BARBEARIA_PADRAO_ID } from '@/constants/barbearia'
import type { AdminPlataforma, DadosEdicaoPlataforma } from '@/services/onboarding'

export function GestaoBarbearia({
  barbeariaId,
  onMudou,
}: {
  barbeariaId: string
  onMudou: () => Promise<boolean>
}) {
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [dados, setDados] = useState<DadosEdicaoPlataforma | null>(null)
  const [admins, setAdmins] = useState<AdminPlataforma[]>([])

  const [nome, setNome] = useState('')
  const [subtitulo, setSubtitulo] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [telefone, setTelefone] = useState('')
  const [endereco, setEndereco] = useState('')

  const [adminId, setAdminId] = useState('')
  const [novaSenha, setNovaSenha] = useState('')

  async function carregar() {
    setErro('')
    const [edicao, lista] = await Promise.all([
      carregarEdicaoBarbeariaPlataforma(barbeariaId),
      listarAdminsBarbeariaPlataforma(barbeariaId),
    ])
    if (!edicao.ok) {
      setErro(edicao.mensagem)
      setCarregando(false)
      return
    }
    setDados(edicao.valor)
    setNome(edicao.valor.nome)
    setSubtitulo(edicao.valor.subtitulo)
    setLogoUrl(edicao.valor.logoUrl ?? '')
    setTelefone(edicao.valor.telefoneContato)
    setEndereco(edicao.valor.endereco)

    if (lista.ok) {
      setAdmins(lista.valor)
      setAdminId((atual) => atual || lista.valor.find((a) => a.ativo)?.id || '')
    } else {
      setErro(lista.mensagem)
    }
    setCarregando(false)
  }

  useEffect(() => {
    void carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [barbeariaId])

  async function aposMudanca(mensagem: string) {
    setErro('')
    setAviso(mensagem)
    await onMudou()
    await carregar()
  }

  async function salvarDados(event: React.FormEvent) {
    event.preventDefault()
    setEnviando(true)
    setErro('')
    setAviso('')
    try {
      const resultado = await editarBarbeariaPlataforma(barbeariaId, {
        nome,
        subtitulo,
        logoUrl: logoUrl.trim() || null,
        telefoneContato: telefone,
        endereco,
      })
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      await aposMudanca('Dados da barbearia atualizados.')
    } finally {
      setEnviando(false)
    }
  }

  async function alternarAtiva() {
    if (!dados) return
    setEnviando(true)
    try {
      const resultado = await definirAtivaBarbeariaPlataformaAcao(barbeariaId, !dados.ativa)
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      await aposMudanca(resultado.valor.ativa ? 'Barbearia ativada.' : 'Barbearia desativada.')
    } finally {
      setEnviando(false)
    }
  }

  async function redefinirSenha(event: React.FormEvent) {
    event.preventDefault()
    setEnviando(true)
    setErro('')
    setAviso('')
    try {
      const resultado = await redefinirSenhaAdminPlataformaAcao(barbeariaId, adminId, novaSenha)
      if (!resultado.ok) {
        setErro(resultado.mensagem)
        return
      }
      setNovaSenha('')
      setAviso('Senha redefinida. Sessões de administração já abertas continuam válidas até expirarem.')
    } finally {
      setEnviando(false)
    }
  }

  if (carregando) {
    return <p className="text-xs text-muted-foreground">Carregando dados da barbearia...</p>
  }
  if (!dados) {
    return erro ? <Aviso>{erro}</Aviso> : null
  }

  const ehPadrao = dados.id === BARBEARIA_PADRAO_ID
  const bloqueiaDesativar = ehPadrao && dados.ativa

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-border bg-background/40 p-4">
      {erro ? <Aviso>{erro}</Aviso> : null}
      {aviso ? <p className="text-sm text-emerald-400">{aviso}</p> : null}

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Situação</h3>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>{dados.ativa ? 'Ativa: responde nas rotas públicas e administrativas.' : 'Desativada: rotas indisponíveis.'}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={enviando || bloqueiaDesativar}
            onClick={alternarAtiva}
          >
            {dados.ativa ? 'Desativar' : 'Ativar'}
          </Button>
        </div>
        {bloqueiaDesativar ? (
          <p className="text-xs text-muted-foreground">
            A João Guilherme Barbearia (rota /) não pode ser desativada pela plataforma.
          </p>
        ) : null}
      </section>

      <form className="flex flex-col gap-3" onSubmit={salvarDados}>
        <h3 className="text-sm font-medium">Dados de identificação e contato</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Nome
            <input className={classeCampo} value={nome} onChange={(e) => setNome(e.target.value)} required />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Subtítulo
            <input className={classeCampo} value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Logotipo (opcional)
            <input
              className={classeCampo}
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="/logo.png ou https://..."
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Telefone de contato
            <input className={classeCampo} type="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} required />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Endereço
          <input className={classeCampo} value={endereco} onChange={(e) => setEndereco(e.target.value)} required />
        </label>
        <p className="text-xs text-muted-foreground">
          O slug ({dados.id}) não muda. As notificações WhatsApp não são alteradas aqui.
        </p>
        <div>
          <Button type="submit" size="sm" disabled={enviando}>
            Salvar dados
          </Button>
        </div>
      </form>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium">Redefinir senha de administrador</h3>
        {admins.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum administrador cadastrado.</p>
        ) : (
          <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={redefinirSenha}>
            <select
              className={classeCampo}
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              required
            >
              {admins.map((admin) => (
                <option key={admin.id} value={admin.id}>
                  {admin.email} ({admin.papel}){admin.ativo ? '' : ' · inativo'}
                </option>
              ))}
            </select>
            <input
              className={classeCampo}
              type="password"
              minLength={8}
              placeholder="Nova senha (mín. 8)"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              required
            />
            <Button type="submit" size="sm" disabled={enviando || !adminId}>
              Redefinir
            </Button>
          </form>
        )}
      </section>
    </div>
  )
}
