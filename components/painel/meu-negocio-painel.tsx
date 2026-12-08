'use client'

import {
  Check,
  ExternalLink,
  ImageIcon,
  Link2,
  Palette,
  Plus,
  Save,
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
  REDES_SOCIAIS,
  type PerfilPublicoNegocio,
  type RedeSocialTipo,
} from '@/utils/meu-negocio'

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
}: {
  barbeariaId: string
  nomeNegocio: string
  linkAgendar: string
  telefoneContato: string
  endereco: string
  onTelefoneChange: (valor: string) => void
  onEnderecoChange: (valor: string) => void
  onSalvarTelefone: () => Promise<void>
  onSalvarEndereco: () => Promise<void>
  conteudoFuncionamento: ReactNode
  temServicoAtivo?: boolean
}) {
  const logoInputRef = useRef<HTMLInputElement>(null)
  const fotoInputRef = useRef<HTMLInputElement>(null)
  const idBase = useId()
  const [aba, setAba] = useState<AbaMeuNegocio>('marca')
  const [perfil, setPerfil] = useState<PerfilPublicoNegocio>(() =>
    lerPerfilMeuNegocio(barbeariaId, nomeNegocio),
  )
  const [aviso, setAviso] = useState('')
  const [redeTipo, setRedeTipo] = useState<RedeSocialTipo>('instagram')
  const [redeValor, setRedeValor] = useState('')
  const [redeRotulo, setRedeRotulo] = useState('')

  useEffect(() => {
    const carregado = lerPerfilMeuNegocio(barbeariaId, nomeNegocio)
    if (!carregado.nome.trim()) carregado.nome = nomeNegocio
    setPerfil(carregado)
  }, [barbeariaId, nomeNegocio])

  const corValida = useMemo(() => {
    const cor = perfil.corPrincipal.trim()
    return /^#[0-9A-Fa-f]{6}$/.test(cor) ? cor : CORES_MARCA[0]
  }, [perfil.corPrincipal])

  function atualizar<K extends keyof PerfilPublicoNegocio>(campo: K, valor: PerfilPublicoNegocio[K]) {
    setPerfil((atual) => ({ ...atual, [campo]: valor }))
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
    setRedeValor('')
    setRedeRotulo('')
    setAviso('Rede social adicionada.')
  }

  function removerRede(id: string) {
    const proximo = { ...perfil, redes: perfil.redes.filter((item) => item.id !== id) }
    setPerfil(proximo)
    gravarPerfilMeuNegocio(barbeariaId, proximo)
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
          onClick={() => setAviso('Cadastro de novas unidades chega em breve neste painel.')}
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
          <form
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5"
            onSubmit={(event) => {
              event.preventDefault()
              void onSalvarTelefone()
            }}
          >
            <h3 className="font-heading text-base font-semibold text-foreground">
              Telefone de contato
            </h3>
            <p className="text-sm text-muted-foreground">
              Número exibido na tela inicial. Apenas o administrador pode alterar este contato.
            </p>
            <label className="flex flex-col gap-1 text-sm" htmlFor={`${idBase}-tel`}>
              Telefone de contato
              <input
                id={`${idBase}-tel`}
                className={classeCampo}
                type="tel"
                value={telefoneContato}
                onChange={(event) => onTelefoneChange(event.target.value)}
                placeholder="+55 24 99841-9361"
                required
              />
            </label>
            <div>
              <Button type="submit">Salvar contato</Button>
            </div>
          </form>

          <form
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5"
            onSubmit={(event) => {
              event.preventDefault()
              void onSalvarEndereco()
            }}
          >
            <h3 className="font-heading text-base font-semibold text-foreground">Endereço</h3>
            <p className="text-sm text-muted-foreground">
              Localização exibida na tela de agendamento e usada no link do Google Maps.
            </p>
            <label className="flex flex-col gap-1 text-sm" htmlFor={`${idBase}-end`}>
              Endereço
              <input
                id={`${idBase}-end`}
                className={classeCampo}
                type="text"
                value={endereco}
                onChange={(event) => onEnderecoChange(event.target.value)}
                placeholder="Rua, número, bairro, cidade, estado, CEP"
                required
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit">Salvar endereço</Button>
              {endereco.trim() ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco.trim())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Testar no Google Maps
                </a>
              ) : null}
            </div>
          </form>
        </div>
      ) : null}

      {aba === 'funcionamento' ? (
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <h3 className="font-heading text-base font-semibold text-foreground">Funcionamento</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Horários de atendimento exibidos na agenda e no link público.
          </p>
          <div className="mt-4">{conteudoFuncionamento}</div>
        </section>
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
