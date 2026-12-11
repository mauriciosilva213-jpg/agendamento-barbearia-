'use client'

import {
  Check,
  ExternalLink,
  ImageIcon,
  Link2,
  AlertTriangle,
  Clock,
  MapPin,
  Palette,
  Plus,
  Save,
  Smartphone,
  Store,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { classeCampo } from '@/components/ui-app'
import { cn } from '@/lib/utils'
import {
  COMODIDADES_SUGERIDAS,
  CORES_MARCA,
  gravarPerfilMeuNegocio,
  lerPerfilMeuNegocio,
  montarEnderecoCompleto,
  REDES_SOCIAIS,
  type EnderecoLocalNegocio,
  type PerfilPublicoNegocio,
  type RedeSocialTipo,
} from '@/utils/meu-negocio'
import { apenasDigitos, formatarTelefone } from '@/utils/telefone'
import {
  gravarUnidadesNegocio,
  lerUnidadesNegocio,
  unidadeNegocioVazia,
  type UnidadeNegocio,
} from '@/utils/unidades-negocio'

type AbaMeuNegocio = 'marca' | 'local' | 'funcionamento' | 'fotos'

const ABAS: { id: AbaMeuNegocio; rotulo: string }[] = [
  { id: 'marca', rotulo: 'Marca' },
  { id: 'local', rotulo: 'Local' },
  { id: 'funcionamento', rotulo: 'Funcionamento' },
  { id: 'fotos', rotulo: 'Fotos e comodidades' },
]

const LIMITE_DESCRICAO = 500

export function MeuNegocioPainel({
  barbeariaId,
  nomeNegocio,
  linkAgendar,
  telefoneContato,
  endereco,
  onTelefoneChange,
  onEnderecoChange,
  onSalvarTelefone,
  onSalvarEndereco,
  conteudoFuncionamento,
  temServicoAtivo = false,
  maxUnidades = 1,
  novaUnidadeLiberada = false,
  onMudarPlano,
}: {
  barbeariaId: string
  nomeNegocio: string
  linkAgendar: string
  telefoneContato: string
  endereco: string
  onTelefoneChange: (valor: string) => void
  onEnderecoChange: (valor: string) => void
  onSalvarTelefone: (telefone?: string) => Promise<void>
  onSalvarEndereco: (endereco?: string) => Promise<void>
  conteudoFuncionamento: ReactNode
  temServicoAtivo?: boolean
  maxUnidades?: number
  novaUnidadeLiberada?: boolean
  onMudarPlano?: () => void
}) {
  const logoInputRef = useRef<HTMLInputElement>(null)
  const fotoInputRef = useRef<HTMLInputElement>(null)
  const idBase = useId()
  const [aba, setAba] = useState<AbaMeuNegocio>('marca')
  const [perfil, setPerfil] = useState<PerfilPublicoNegocio>(() =>
    lerPerfilMeuNegocio(barbeariaId, nomeNegocio),
  )
  const [aviso, setAviso] = useState('')
  const [unidades, setUnidades] = useState<UnidadeNegocio[]>(() => lerUnidadesNegocio(barbeariaId))
  const [cadastroUnidadeAberto, setCadastroUnidadeAberto] = useState(false)
  const [rascunhoUnidade, setRascunhoUnidade] = useState<UnidadeNegocio>(unidadeNegocioVazia)
  const [redeTipo, setRedeTipo] = useState<RedeSocialTipo>('instagram')
  const [redeValor, setRedeValor] = useState('')
  const [redeRotulo, setRedeRotulo] = useState('')

  useEffect(() => {
    const carregado = lerPerfilMeuNegocio(barbeariaId, nomeNegocio)
    if (!carregado.nome.trim()) carregado.nome = nomeNegocio
    setPerfil(carregado)
    setUnidades(lerUnidadesNegocio(barbeariaId))
    setCadastroUnidadeAberto(false)
    if (carregado.redes.length > 0 || carregado.nome.trim()) {
      void fetch('/api/divulgacao/perfil-publico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          barbeariaId,
          perfil: { nome: carregado.nome, redes: carregado.redes },
        }),
      }).catch(() => {
        // sync opcional
      })
    }
  }, [barbeariaId, nomeNegocio])

  const corValida = useMemo(() => {
    const cor = perfil.corPrincipal.trim()
    return /^#[0-9A-Fa-f]{6}$/.test(cor) ? cor : CORES_MARCA[0]
  }, [perfil.corPrincipal])

  function atualizar<K extends keyof PerfilPublicoNegocio>(campo: K, valor: PerfilPublicoNegocio[K]) {
    setPerfil((atual) => ({ ...atual, [campo]: valor }))
  }

  function atualizarLocal<K extends keyof EnderecoLocalNegocio>(
    campo: K,
    valor: EnderecoLocalNegocio[K],
  ) {
    setPerfil((atual) => ({
      ...atual,
      local: { ...atual.local, [campo]: valor },
    }))
  }

  function formatarCepDigitando(valor: string) {
    const digitos = apenasDigitos(valor).slice(0, 8)
    if (digitos.length <= 5) return digitos
    return `${digitos.slice(0, 5)}-${digitos.slice(5)}`
  }

  async function buscarCep() {
    const cep = apenasDigitos(perfil.local.cep)
    if (cep.length !== 8) return
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      if (!resposta.ok) return
      const dados = (await resposta.json()) as {
        erro?: boolean
        logradouro?: string
        bairro?: string
        localidade?: string
        uf?: string
      }
      if (dados.erro) {
        setAviso('CEP não encontrado.')
        return
      }
      setPerfil((atual) => ({
        ...atual,
        local: {
          ...atual.local,
          rua: dados.logradouro?.trim() || atual.local.rua,
          bairro: dados.bairro?.trim() || atual.local.bairro,
          cidade: dados.localidade?.trim() || atual.local.cidade,
          uf: dados.uf?.trim() || atual.local.uf,
        },
      }))
    } catch {
      setAviso('Não foi possível consultar o CEP agora.')
    }
  }

  function atualizarRascunhoLocal<K extends keyof EnderecoLocalNegocio>(
    campo: K,
    valor: EnderecoLocalNegocio[K],
  ) {
    setRascunhoUnidade((atual) => ({
      ...atual,
      local: { ...atual.local, [campo]: valor },
    }))
  }

  async function buscarCepUnidade() {
    const cep = apenasDigitos(rascunhoUnidade.local.cep)
    if (cep.length !== 8) return
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      if (!resposta.ok) return
      const dados = (await resposta.json()) as {
        erro?: boolean
        logradouro?: string
        bairro?: string
        localidade?: string
        uf?: string
      }
      if (dados.erro) {
        setAviso('CEP não encontrado.')
        return
      }
      setRascunhoUnidade((atual) => ({
        ...atual,
        local: {
          ...atual.local,
          rua: dados.logradouro?.trim() || atual.local.rua,
          bairro: dados.bairro?.trim() || atual.local.bairro,
          cidade: dados.localidade?.trim() || atual.local.cidade,
          uf: dados.uf?.trim() || atual.local.uf,
        },
      }))
    } catch {
      setAviso('Não foi possível consultar o CEP agora.')
    }
  }

  function salvarUnidade(event: React.FormEvent) {
    event.preventDefault()
    const nome = rascunhoUnidade.nome.trim()
    if (!nome) {
      setAviso('Informe o nome da unidade.')
      return
    }
    if (!montarEnderecoCompleto(rascunhoUnidade.local).trim()) {
      setAviso('Preencha ao menos rua, número e cidade da nova unidade.')
      return
    }
    if (1 + unidades.length >= maxUnidades) {
      setCadastroUnidadeAberto(false)
      setAviso(`O plano inclui até ${maxUnidades} unidades.`)
      return
    }
    const proxima: UnidadeNegocio = {
      ...rascunhoUnidade,
      id: `unidade-${Date.now().toString(36)}`,
      nome,
      telefone: rascunhoUnidade.telefone.trim(),
    }
    const lista = [...unidades, proxima]
    setUnidades(lista)
    gravarUnidadesNegocio(barbeariaId, lista)
    setCadastroUnidadeAberto(false)
    setRascunhoUnidade(unidadeNegocioVazia())
    setAviso(`${nome} cadastrada. Esta barbearia agora tem ${1 + lista.length} unidades.`)
  }

  function removerUnidade(id: string) {
    const lista = unidades.filter((item) => item.id !== id)
    setUnidades(lista)
    gravarUnidadesNegocio(barbeariaId, lista)
    setAviso('Unidade removida.')
  }

  async function salvarLocal() {
    const enderecoMontado = montarEnderecoCompleto(perfil.local)
    if (!enderecoMontado.trim()) {
      setAviso('Preencha ao menos rua, número e cidade do endereço.')
      return
    }
    if (!telefoneContato.trim()) {
      setAviso('Informe o telefone de contato.')
      return
    }
    gravarPerfilMeuNegocio(barbeariaId, perfil)
    onEnderecoChange(enderecoMontado)
    onTelefoneChange(telefoneContato)
    try {
      await onSalvarTelefone(telefoneContato)
      await onSalvarEndereco(enderecoMontado)
      setAviso('Endereço e contato salvos.')
    } catch {
      setAviso('Não foi possível salvar endereço e contato.')
    }
  }

  function sincronizarPerfilPublico(proximo: PerfilPublicoNegocio) {
    void fetch('/api/divulgacao/perfil-publico', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        barbeariaId,
        perfil: {
          nome: proximo.nome,
          redes: proximo.redes,
        },
      }),
    }).catch(() => {
      // perfil local permanece
    })
  }

  function salvarPerfil() {
    const nome = perfil.nome.trim() || nomeNegocio
    const proximo = {
      ...perfil,
      nome,
      descricao: perfil.descricao.slice(0, LIMITE_DESCRICAO),
      corPrincipal: corValida,
    }
    setPerfil(proximo)
    gravarPerfilMeuNegocio(barbeariaId, proximo)
    sincronizarPerfilPublico(proximo)
    setAviso('Perfil público salvo.')
  }

  function salvarMarcaVisual() {
    const proximo = { ...perfil, corPrincipal: corValida }
    setPerfil(proximo)
    gravarPerfilMeuNegocio(barbeariaId, proximo)
    setAviso('Logo e cor salvos.')
  }

  function lerArquivoComoDataUrl(arquivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader()
      leitor.onload = () => resolve(String(leitor.result ?? ''))
      leitor.onerror = () => reject(new Error('Falha ao ler arquivo'))
      leitor.readAsDataURL(arquivo)
    })
  }

  async function aoEnviarLogo(arquivo: File | null) {
    if (!arquivo) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(arquivo.type)) {
      setAviso('Use PNG, JPG ou WebP.')
      return
    }
    if (arquivo.size > 1_500_000) {
      setAviso('A logo deve ter no máximo 1,5 MB.')
      return
    }
    try {
      const dataUrl = await lerArquivoComoDataUrl(arquivo)
      const proximo = { ...perfil, logoDataUrl: dataUrl }
      setPerfil(proximo)
      gravarPerfilMeuNegocio(barbeariaId, proximo)
      setAviso('Logo atualizada.')
    } catch {
      setAviso('Não foi possível ler a imagem.')
    }
  }

  async function aoEnviarFoto(arquivo: File | null) {
    if (!arquivo) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(arquivo.type)) {
      setAviso('Use PNG, JPG ou WebP.')
      return
    }
    if (arquivo.size > 1_500_000) {
      setAviso('Cada foto deve ter no máximo 1,5 MB.')
      return
    }
    if (perfil.fotos.length >= 8) {
      setAviso('Limite de 8 fotos atingido.')
      return
    }
    try {
      const dataUrl = await lerArquivoComoDataUrl(arquivo)
      const proximo = { ...perfil, fotos: [...perfil.fotos, dataUrl] }
      setPerfil(proximo)
      gravarPerfilMeuNegocio(barbeariaId, proximo)
      setAviso('Foto adicionada.')
    } catch {
      setAviso('Não foi possível ler a foto.')
    }
  }

  function adicionarRede() {
    const valor = redeValor.trim()
    if (!valor) {
      setAviso('Informe o @ ou o link da rede social.')
      return
    }
    const proximo = {
      ...perfil,
      redes: [
        ...perfil.redes,
        {
          id: `rede-${Date.now()}`,
          tipo: redeTipo,
          valor,
          rotulo: redeRotulo.trim(),
        },
      ],
    }
    setPerfil(proximo)
    gravarPerfilMeuNegocio(barbeariaId, proximo)
    sincronizarPerfilPublico(proximo)
    setRedeValor('')
    setRedeRotulo('')
    setAviso('Rede social adicionada.')
  }

  function removerRede(id: string) {
    const proximo = { ...perfil, redes: perfil.redes.filter((item) => item.id !== id) }
    setPerfil(proximo)
    gravarPerfilMeuNegocio(barbeariaId, proximo)
    sincronizarPerfilPublico(proximo)
  }

  function alternarComodidade(nome: string) {
    const existe = perfil.comodidades.includes(nome)
    const comodidades = existe
      ? perfil.comodidades.filter((item) => item !== nome)
      : [...perfil.comodidades, nome]
    const proximo = { ...perfil, comodidades }
    setPerfil(proximo)
    gravarPerfilMeuNegocio(barbeariaId, proximo)
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Meu negócio
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Marca, endereço, horário de funcionamento e fotos do seu negócio.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (!novaUnidadeLiberada) {
              setAviso('')
              onMudarPlano?.()
              return
            }
            if (1 + unidades.length >= maxUnidades) {
              setAba('local')
              setCadastroUnidadeAberto(false)
              setAviso(`O plano inclui até ${maxUnidades} unidades.`)
              return
            }
            setAviso('')
            setRascunhoUnidade(unidadeNegocioVazia())
            setCadastroUnidadeAberto(true)
            setAba('local')
          }}
        >
          <Plus className="h-4 w-4" />
          Nova unidade
        </Button>
      </header>

      <div
        role="tablist"
        aria-label="Seções do negócio"
        className="flex gap-1 overflow-x-auto border-b border-border"
      >
        {ABAS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={aba === item.id}
            onClick={() => setAba(item.id)}
            className={cn(
              'shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              aba === item.id
                ? 'border-brand-gold text-brand-gold'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      {aviso ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-foreground"
        >
          {aviso}
        </p>
      ) : null}

      {aba === 'marca' ? (
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-2">
              <Store className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <div>
                <h3 className="font-heading text-base font-semibold text-foreground">
                  Perfil público
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Nome e textos que aparecem no link de agendamento e nas mensagens.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-sm" htmlFor={`${idBase}-nome`}>
                Nome
                <input
                  id={`${idBase}-nome`}
                  className={classeCampo}
                  value={perfil.nome}
                  onChange={(event) => atualizar('nome', event.target.value)}
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm" htmlFor={`${idBase}-email`}>
                  E-mail público
                  <input
                    id={`${idBase}-email`}
                    type="email"
                    className={classeCampo}
                    value={perfil.emailPublico}
                    onChange={(event) => atualizar('emailPublico', event.target.value)}
                    placeholder="contato@seunegocio.com"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm" htmlFor={`${idBase}-publico`}>
                  Público-alvo
                  <input
                    id={`${idBase}-publico`}
                    className={classeCampo}
                    value={perfil.publicoAlvo}
                    onChange={(event) => atualizar('publicoAlvo', event.target.value)}
                    placeholder="Ex.: homens 18–45"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-sm" htmlFor={`${idBase}-desc`}>
                Descrição pública
                <textarea
                  id={`${idBase}-desc`}
                  className={cn(classeCampo, 'min-h-28 resize-y py-2')}
                  maxLength={LIMITE_DESCRICAO}
                  value={perfil.descricao}
                  onChange={(event) => atualizar('descricao', event.target.value)}
                />
                <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>Aparece no link de agendamento, embaixo do nome do negócio.</span>
                  <span>
                    {perfil.descricao.length}/{LIMITE_DESCRICAO}
                  </span>
                </span>
              </label>

              <div>
                <Button type="button" onClick={salvarPerfil}>
                  <Save className="h-4 w-4" />
                  Salvar perfil
                </Button>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-2">
              <Palette className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <div>
                <h3 className="font-heading text-base font-semibold text-foreground">Logo e cor</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Logo, cor principal e atalhos para a presença pública.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className="flex size-20 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/50">
                {perfil.logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={perfil.logoDataUrl}
                    alt="Logo do negócio"
                    className="size-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                )}
              </div>
              <div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(event) => {
                    void aoEnviarLogo(event.target.files?.[0] ?? null)
                    event.target.value = ''
                  }}
                />
                <Button type="button" variant="outline" onClick={() => logoInputRef.current?.click()}>
                  <Upload className="h-4 w-4" />
                  Enviar logo
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">
                  PNG, JPG ou WebP. Quadrada fica melhor.
                </p>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-sm font-semibold text-foreground">Cor principal</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Usada nos botões e destaques do link de agendamento e no checklist de captação.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {CORES_MARCA.map((cor) => {
                  const selecionada = corValida.toUpperCase() === cor.toUpperCase()
                  const clara = cor.toUpperCase() === '#C8C1B7'
                  return (
                    <button
                      key={cor}
                      type="button"
                      aria-label={`Selecionar cor ${cor}`}
                      aria-pressed={selecionada}
                      onClick={() => atualizar('corPrincipal', cor)}
                      className={cn(
                        'size-9 rounded-full border-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        selecionada ? 'border-brand-gold ring-2 ring-brand-gold/40' : 'border-border/60',
                        clara && 'border-border',
                      )}
                      style={{ backgroundColor: cor }}
                    />
                  )
                })}
              </div>
              <input
                className={cn(classeCampo, 'mt-3')}
                value={perfil.corPrincipal}
                onChange={(event) => atualizar('corPrincipal', event.target.value)}
                placeholder="#EBA33C"
                spellCheck={false}
              />
            </div>

            <div className="mt-6 rounded-xl bg-muted/40 p-4">
              <h4 className="font-heading text-sm font-semibold text-foreground">
                Prévia da página de agendamento
              </h4>
              <p className="mt-1 text-sm text-muted-foreground">
                O mesmo tom aparece no checklist de &quot;O que precisa estar pronto&quot;.
              </p>
              <div className="mt-3 flex items-start gap-3 rounded-lg border border-border bg-background/70 px-3 py-3">
                <span
                  className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: temServicoAtivo ? corValida : '#9CA3AF' }}
                >
                  <Check className="h-3 w-3 text-white" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Pelo menos 1 serviço ativo
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Estado concluído usando a cor principal da marca.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-muted/40 p-4">
              <h4 className="font-heading text-sm font-semibold text-foreground">Links principais</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                O mesmo endereço e a mesma marca valem para todos os seus links de agendamento.
              </p>
              <div className="relative mt-3">
                <input
                  className={cn(classeCampo, 'bg-muted/60 pr-10')}
                  value={linkAgendar}
                  readOnly
                />
                <a
                  href={linkAgendar}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Abrir link de agendamento"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div className="mt-4">
              <Button type="button" onClick={salvarMarcaVisual}>
                <Save className="h-4 w-4" />
                Salvar logo e cor
              </Button>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <div className="flex items-start gap-2">
              <Link2 className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <h3 className="font-heading text-base font-semibold text-foreground">Redes sociais</h3>
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <select
                className={classeCampo}
                value={redeTipo}
                onChange={(event) => setRedeTipo(event.target.value as RedeSocialTipo)}
              >
                {REDES_SOCIAIS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.rotulo}
                  </option>
                ))}
              </select>
              <input
                className={classeCampo}
                value={redeValor}
                onChange={(event) => setRedeValor(event.target.value)}
                placeholder="@seunegocio ou link do perfil"
              />
              <input
                className={classeCampo}
                value={redeRotulo}
                onChange={(event) => setRedeRotulo(event.target.value)}
                placeholder="Rótulo opcional"
              />
              <Button type="button" className="w-full" onClick={adicionarRede}>
                Adicionar
              </Button>
            </div>

            {perfil.redes.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                Nenhuma rede social cadastrada ainda.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-2">
                {perfil.redes.map((rede) => {
                  const tipo = REDES_SOCIAIS.find((item) => item.id === rede.tipo)?.rotulo ?? rede.tipo
                  return (
                    <li
                      key={rede.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/40 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">
                          {tipo}
                          {rede.rotulo ? ` · ${rede.rotulo}` : ''}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{rede.valor}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removerRede(rede.id)}
                        className="rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label="Remover rede social"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {aba === 'local' ? (
        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-heading text-lg font-semibold text-foreground">Unidades</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {1 + unidades.length} de {maxUnidades}{' '}
                  {maxUnidades === 1 ? 'unidade' : 'unidades'} neste plano. A unidade atual é a deste
                  painel.
                </p>
              </div>
            </div>
            <ul className="mt-4 flex flex-col gap-2">
              <li className="rounded-xl border border-border bg-surface-subtle px-3 py-3">
                <p className="text-sm font-semibold text-foreground">{nomeNegocio}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Unidade atual</p>
              </li>
              {unidades.map((unidade) => (
                <li
                  key={unidade.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border px-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">{unidade.nome}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[montarEnderecoCompleto(unidade.local), unidade.telefone]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removerUnidade(unidade.id)}
                    className="shrink-0 text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>

            {cadastroUnidadeAberto ? (
              <form className="mt-4 flex flex-col gap-4 border-t border-border pt-4" onSubmit={salvarUnidade}>
                <h4 className="font-heading text-base font-semibold text-foreground">Nova unidade</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm sm:col-span-2" htmlFor={`${idBase}-unidade-nome`}>
                    <span className="font-medium text-foreground">Nome da unidade</span>
                    <input
                      id={`${idBase}-unidade-nome`}
                      className={classeCampo}
                      value={rascunhoUnidade.nome}
                      onChange={(event) =>
                        setRascunhoUnidade((atual) => ({ ...atual, nome: event.target.value }))
                      }
                      placeholder="Filial Centro"
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm sm:col-span-2" htmlFor={`${idBase}-unidade-tel`}>
                    <span className="font-medium text-foreground">Telefone</span>
                    <input
                      id={`${idBase}-unidade-tel`}
                      className={classeCampo}
                      type="tel"
                      value={rascunhoUnidade.telefone}
                      onChange={(event) =>
                        setRascunhoUnidade((atual) => ({
                          ...atual,
                          telefone: formatarTelefone(event.target.value),
                        }))
                      }
                      placeholder="(24) 99999-9999"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-unidade-cep`}>
                    <span className="font-medium text-foreground">CEP</span>
                    <input
                      id={`${idBase}-unidade-cep`}
                      className={classeCampo}
                      inputMode="numeric"
                      value={rascunhoUnidade.local.cep}
                      onChange={(event) =>
                        atualizarRascunhoLocal('cep', formatarCepDigitando(event.target.value))
                      }
                      onBlur={() => void buscarCepUnidade()}
                      placeholder="00000-000"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm sm:col-span-2" htmlFor={`${idBase}-unidade-rua`}>
                    <span className="font-medium text-foreground">Rua</span>
                    <input
                      id={`${idBase}-unidade-rua`}
                      className={classeCampo}
                      value={rascunhoUnidade.local.rua}
                      onChange={(event) => atualizarRascunhoLocal('rua', event.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-unidade-numero`}>
                    <span className="font-medium text-foreground">Número</span>
                    <input
                      id={`${idBase}-unidade-numero`}
                      className={classeCampo}
                      value={rascunhoUnidade.local.numero}
                      onChange={(event) => atualizarRascunhoLocal('numero', event.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-unidade-bairro`}>
                    <span className="font-medium text-foreground">Bairro</span>
                    <input
                      id={`${idBase}-unidade-bairro`}
                      className={classeCampo}
                      value={rascunhoUnidade.local.bairro}
                      onChange={(event) => atualizarRascunhoLocal('bairro', event.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-unidade-cidade`}>
                    <span className="font-medium text-foreground">Cidade</span>
                    <input
                      id={`${idBase}-unidade-cidade`}
                      className={classeCampo}
                      value={rascunhoUnidade.local.cidade}
                      onChange={(event) => atualizarRascunhoLocal('cidade', event.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-unidade-uf`}>
                    <span className="font-medium text-foreground">UF</span>
                    <input
                      id={`${idBase}-unidade-uf`}
                      className={classeCampo}
                      maxLength={2}
                      value={rascunhoUnidade.local.uf}
                      onChange={(event) =>
                        atualizarRascunhoLocal(
                          'uf',
                          event.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase(),
                        )
                      }
                    />
                  </label>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setCadastroUnidadeAberto(false)
                      setRascunhoUnidade(unidadeNegocioVazia())
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit">
                    <Save className="h-4 w-4" />
                    Salvar unidade
                  </Button>
                </div>
              </form>
            ) : null}
          </section>

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-brand-gold/30 bg-brand-gold/15 text-brand-gold">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="font-heading text-lg font-semibold text-foreground">
                Endereço e contato
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Aparece no link de agendamento, nas mensagens e na nota fiscal.
              </p>
            </div>
          </div>

          <form
            className="mt-6 flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              void salvarLocal()
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-cep`}>
                <span className="font-medium text-foreground">CEP</span>
                <input
                  id={`${idBase}-cep`}
                  className={classeCampo}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  value={perfil.local.cep}
                  onChange={(event) => atualizarLocal('cep', formatarCepDigitando(event.target.value))}
                  onBlur={() => void buscarCep()}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm sm:col-span-2" htmlFor={`${idBase}-rua`}>
                <span className="font-medium text-foreground">Rua</span>
                <input
                  id={`${idBase}-rua`}
                  className={classeCampo}
                  autoComplete="address-line1"
                  value={perfil.local.rua}
                  onChange={(event) => atualizarLocal('rua', event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-numero`}>
                <span className="font-medium text-foreground">Número</span>
                <input
                  id={`${idBase}-numero`}
                  className={classeCampo}
                  autoComplete="address-line2"
                  value={perfil.local.numero}
                  onChange={(event) => atualizarLocal('numero', event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-complemento`}>
                <span className="font-medium text-foreground">Complemento</span>
                <input
                  id={`${idBase}-complemento`}
                  className={classeCampo}
                  placeholder="Sala, loja, andar"
                  value={perfil.local.complemento}
                  onChange={(event) => atualizarLocal('complemento', event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-bairro`}>
                <span className="font-medium text-foreground">Bairro</span>
                <input
                  id={`${idBase}-bairro`}
                  className={classeCampo}
                  value={perfil.local.bairro}
                  onChange={(event) => atualizarLocal('bairro', event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-cidade`}>
                <span className="font-medium text-foreground">Cidade</span>
                <input
                  id={`${idBase}-cidade`}
                  className={classeCampo}
                  autoComplete="address-level2"
                  value={perfil.local.cidade}
                  onChange={(event) => atualizarLocal('cidade', event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-uf`}>
                <span className="font-medium text-foreground">UF</span>
                <input
                  id={`${idBase}-uf`}
                  className={classeCampo}
                  maxLength={2}
                  autoComplete="address-level1"
                  value={perfil.local.uf}
                  onChange={(event) =>
                    atualizarLocal('uf', event.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())
                  }
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-maps`}>
              <span className="font-medium text-foreground">Link do Google Maps</span>
              <input
                id={`${idBase}-maps`}
                className={classeCampo}
                type="url"
                inputMode="url"
                placeholder="https://maps.app.goo.gl/..."
                value={perfil.local.linkMaps}
                onChange={(event) => atualizarLocal('linkMaps', event.target.value)}
              />
              <span className="text-[13px] leading-relaxed text-muted-foreground">
                Com o link, o bot manda o pino do mapa no WhatsApp junto do endereço. No Google Maps,
                abra o seu negócio, toque em Compartilhar e copie o link.
              </span>
            </label>

            <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-tel`}>
              <span className="font-medium text-foreground">Telefone</span>
              <div className="flex overflow-hidden rounded-lg border border-border bg-background focus-within:ring-2 focus-within:ring-ring">
                <span className="inline-flex shrink-0 items-center gap-1.5 border-r border-border bg-surface-subtle px-3 text-sm font-semibold text-muted-foreground">
                  BR +55
                </span>
                <input
                  id={`${idBase}-tel`}
                  className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-foreground outline-none"
                  type="tel"
                  autoComplete="tel-national"
                  value={telefoneContato}
                  onChange={(event) =>
                    onTelefoneChange(formatarTelefone(event.target.value))
                  }
                  placeholder="(24) 99999-9999"
                  required
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5 text-sm" htmlFor={`${idBase}-google`}>
              <span className="font-medium text-foreground">Link do Google</span>
              <input
                id={`${idBase}-google`}
                className={classeCampo}
                type="url"
                inputMode="url"
                placeholder="https://g.page/..."
                value={perfil.local.linkGoogle}
                onChange={(event) => atualizarLocal('linkGoogle', event.target.value)}
              />
              <span className="text-[13px] leading-relaxed text-muted-foreground">
                Link do seu perfil no Google. Vai no pedido de avaliação depois do atendimento.
              </span>
            </label>

            {endereco.trim() && !perfil.local.rua.trim() ? (
              <p className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-[13px] text-muted-foreground">
                Endereço atual salvo: <span className="text-foreground">{endereco}</span>. Preencha
                os campos acima para organizar e atualizar.
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {(perfil.local.linkMaps.trim() || montarEnderecoCompleto(perfil.local) || endereco.trim()) ? (
                <a
                  href={
                    perfil.local.linkMaps.trim() ||
                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      montarEnderecoCompleto(perfil.local) || endereco.trim(),
                    )}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-brand-gold underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Testar no Google Maps
                </a>
              ) : null}
              <Button type="submit">
                <Save className="h-4 w-4" />
                Salvar
              </Button>
            </div>
          </form>
        </section>
        </div>
      ) : null}

      {aba === 'funcionamento' ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-3.5 py-3 text-sm text-muted-foreground">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-gold" aria-hidden="true" />
            <p>
              O horário de cada profissional, dentro do funcionamento, fica em{' '}
              <strong className="font-semibold text-foreground">Expediente</strong>.
            </p>
          </div>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Funcionamento</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Horários de atendimento exibidos na agenda e no link público.
            </p>
            <div className="mt-4">{conteudoFuncionamento}</div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-gold/30 bg-brand-gold/15 text-brand-gold">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-heading text-lg font-semibold text-foreground">
                    Fila pelo WhatsApp
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    O cliente entra na fila de chegada pelo WhatsApp e recebe um aviso quando a vez
                    estiver perto.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                className="shrink-0 self-start"
                onClick={() => {
                  const remotos = Math.min(
                    20,
                    Math.max(1, Number(perfil.filaWhatsapp.remotosMaximos) || 2),
                  )
                  const proximo = {
                    ...perfil,
                    filaWhatsapp: {
                      ...perfil.filaWhatsapp,
                      remotosMaximos: remotos,
                      ativa:
                        perfil.filaWhatsapp.diasOrdemChegada.length > 0
                          ? perfil.filaWhatsapp.ativa
                          : false,
                    },
                  }
                  setPerfil(proximo)
                  gravarPerfilMeuNegocio(barbeariaId, proximo)
                  setAviso('Configuração da fila pelo WhatsApp salva.')
                }}
              >
                <Save className="h-4 w-4" />
                Salvar
              </Button>
            </div>

            <div className="mt-5 flex flex-col gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Dias por ordem de chegada
                </p>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Marque os dias em que o atendimento segue a fila, sem horário marcado.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(
                    [
                      ['seg', 'Seg'],
                      ['ter', 'Ter'],
                      ['qua', 'Qua'],
                      ['qui', 'Qui'],
                      ['sex', 'Sex'],
                      ['sab', 'Sáb'],
                      ['dom', 'Dom'],
                    ] as const
                  ).map(([id, rotulo]) => {
                    const ativo = perfil.filaWhatsapp.diasOrdemChegada.includes(id)
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={ativo}
                        onClick={() => {
                          const dias = ativo
                            ? perfil.filaWhatsapp.diasOrdemChegada.filter((d) => d !== id)
                            : [...perfil.filaWhatsapp.diasOrdemChegada, id]
                          atualizar('filaWhatsapp', {
                            ...perfil.filaWhatsapp,
                            diasOrdemChegada: dias,
                            ativa: dias.length === 0 ? false : perfil.filaWhatsapp.ativa,
                          })
                        }}
                        className={cn(
                          'rounded-lg border px-3 py-1.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                          ativo
                            ? 'border-brand-gold bg-brand-gold/15 text-brand-gold'
                            : 'border-border bg-surface-subtle text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {rotulo}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={perfil.filaWhatsapp.ativa}
                  aria-disabled={perfil.filaWhatsapp.diasOrdemChegada.length === 0}
                  disabled={perfil.filaWhatsapp.diasOrdemChegada.length === 0}
                  onClick={() => {
                    if (perfil.filaWhatsapp.diasOrdemChegada.length === 0) return
                    atualizar('filaWhatsapp', {
                      ...perfil.filaWhatsapp,
                      ativa: !perfil.filaWhatsapp.ativa,
                    })
                  }}
                  className={cn(
                    'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
                    perfil.filaWhatsapp.ativa
                      ? 'border-brand-gold/50 bg-brand-gold'
                      : 'border-border bg-muted',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'inline-block size-5 rounded-full bg-background shadow transition',
                      perfil.filaWhatsapp.ativa ? 'translate-x-6' : 'translate-x-1',
                    )}
                  />
                </button>
                <span className="text-sm font-medium text-foreground">
                  Fila remota pelo WhatsApp
                </span>
              </div>

              {perfil.filaWhatsapp.diasOrdemChegada.length === 0 ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-sm text-amber-100/90"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                    aria-hidden="true"
                  />
                  <p>
                    Para ligar, deixe pelo menos um dia por ordem de chegada no Funcionamento, acima.
                  </p>
                </div>
              ) : null}

              <label className="flex max-w-xs flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">
                  Remotos esperando ao mesmo tempo
                </span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className={cn(classeCampo, 'w-24')}
                  value={perfil.filaWhatsapp.remotosMaximos}
                  onChange={(event) =>
                    atualizar('filaWhatsapp', {
                      ...perfil.filaWhatsapp,
                      remotosMaximos: Number(event.target.value) || 1,
                    })
                  }
                />
                <span className="text-[13px] leading-relaxed text-muted-foreground">
                  Com esse número esperando, a entrada pelo WhatsApp fecha até alguém sair. De 1 a
                  20.
                </span>
              </label>
            </div>

            <div className="mt-6 border-t border-border pt-5">
              <h4 className="font-heading text-sm font-semibold text-foreground">Como funciona</h4>
              <ul className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-muted-foreground">
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-gold" />
                  Quando faltar ~15 min para a vez, o cliente recebe um aviso para vir.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-gold" />
                  Quem não responde ao aviso em 10 min sai da fila.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-gold" />
                  Quem disse que está a caminho e não chega em 10 min na frente da fila sai da fila.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-gold" />
                  Ninguém leva falta sozinho: só conta a falta que a equipe marca em &quot;Não
                  apareceu?&quot;, na agenda.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-gold" />
                  60 min depois da hora de fechar, quem não chegou sai da fila.
                </li>
              </ul>
            </div>
          </section>
        </div>
      ) : null}

      {aba === 'fotos' ? (
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Fotos</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Imagens do salão para o link de agendamento e a vitrine pública.
            </p>
            <input
              ref={fotoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(event) => {
                void aoEnviarFoto(event.target.files?.[0] ?? null)
                event.target.value = ''
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => fotoInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              Enviar foto
            </Button>

            {perfil.fotos.length === 0 ? (
              <p className="mt-6 text-sm text-muted-foreground">Nenhuma foto cadastrada ainda.</p>
            ) : (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {perfil.fotos.map((foto, index) => (
                  <li key={`${index}-${foto.slice(0, 24)}`} className="relative overflow-hidden rounded-xl border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={foto} alt={`Foto ${index + 1}`} className="aspect-video w-full object-cover" />
                    <button
                      type="button"
                      className="absolute top-2 right-2 rounded-full bg-background/90 p-1 text-foreground shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Remover foto ${index + 1}`}
                      onClick={() => {
                        const fotos = perfil.fotos.filter((_, i) => i !== index)
                        const proximo = { ...perfil, fotos }
                        setPerfil(proximo)
                        gravarPerfilMeuNegocio(barbeariaId, proximo)
                      }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
            <h3 className="font-heading text-base font-semibold text-foreground">Comodidades</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Destaques que ajudam o cliente a escolher o seu salão.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {COMODIDADES_SUGERIDAS.map((item) => {
                const ativo = perfil.comodidades.includes(item)
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => alternarComodidade(item)}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      ativo
                        ? 'border-brand-gold bg-brand-gold/15 text-brand-gold'
                        : 'border-border bg-surface-subtle text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {item}
                  </button>
                )
              })}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}
