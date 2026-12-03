import { BARBEARIA_PADRAO_ID, INTERVALO_MINUTOS, ORDEM_DIAS, ROTULO_DIA } from '@/constants/barbearia'
import { gerarHashSenha } from '@/lib/senha'
import { slugValido } from '@/lib/tenant'
import type {
  Barbearia,
  Configuracao,
  OnboardingBarbeariaInput,
  Profissional,
  RegistroAuditoriaPlataforma,
  Resultado,
  Servico,
} from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { ErroSlugDuplicado } from '@/storage/repositorio'
import { minutosDoHorario } from '@/utils/tempo'

const SLUGS_RESERVADOS = new Set([
  BARBEARIA_PADRAO_ID,
  'romulo-barber',
  'admin',
  'agendar',
  'consultar',
  'api',
  'b',
  'plataforma',
  'login',
  'cadastro',
  'novo',
  'demo',
])

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SENHAS_PROIBIDAS = new Set(['1234', '123456', '12345678', 'password', 'admin123'])

function validarSenhaAdmin(senha: string): string | null {
  const normalizada = senha.trim().toLowerCase()
  if (!normalizada || SENHAS_PROIBIDAS.has(normalizada) || normalizada === '1234') {
    return 'Esta senha não é permitida. Escolha uma senha forte com pelo menos 8 caracteres.'
  }
  if (senha.length < 8) {
    return 'A senha deve ter pelo menos 8 caracteres.'
  }
  return null
}

export async function listarAuditoriaPlataformaServico(
  limite = 50,
): Promise<RegistroAuditoriaPlataforma[]> {
  return obterRepositorio().listarAuditoriaPlataforma(limite)
}

function gerarIdItem(prefixo: string, nome: string, indice: number): string {
  const base = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  return `${prefixo}-${base || 'item'}-${indice + 1}`
}

export async function listarBarbeariasPlataforma(): Promise<Barbearia[]> {
  return obterRepositorio().listarBarbearias()
}

export interface AdminPlataforma {
  id: string
  email: string
  nome: string
  papel: string
  ativo: boolean
}

export async function listarAdminsPlataforma(barbeariaId: string): Promise<Resultado<AdminPlataforma[]>> {
  const repositorio = obterRepositorio()
  const barbearia = await repositorio.obterBarbeariaPorId(barbeariaId)
  if (!barbearia) return { ok: false, mensagem: 'Barbearia não encontrada.' }

  const usuarios = await repositorio.listarUsuariosAdmin(barbeariaId)
  return {
    ok: true,
    valor: usuarios.map((u) => ({
      id: u.id,
      email: u.email,
      nome: u.nome,
      papel: u.papel,
      ativo: u.ativo,
    })),
  }
}

export interface DadosEdicaoPlataforma {
  id: string
  nome: string
  subtitulo: string
  logoUrl: string | null
  ativa: boolean
  telefoneContato: string
  endereco: string
}

export async function obterDadosEdicaoPlataforma(
  barbeariaId: string,
): Promise<Resultado<DadosEdicaoPlataforma>> {
  const repositorio = obterRepositorio()
  const barbearia = await repositorio.obterBarbeariaPorId(barbeariaId)
  if (!barbearia) return { ok: false, mensagem: 'Barbearia não encontrada.' }

  const configuracao = await repositorio.obterConfiguracao(barbeariaId)
  return {
    ok: true,
    valor: {
      id: barbearia.id,
      nome: barbearia.nome,
      subtitulo: barbearia.subtitulo,
      logoUrl: barbearia.logoUrl,
      ativa: barbearia.ativa,
      telefoneContato: configuracao.telefoneContato,
      endereco: configuracao.endereco,
    },
  }
}

export interface EdicaoBarbeariaInput {
  nome: string
  subtitulo: string
  logoUrl?: string | null
  telefoneContato: string
  endereco: string
}

/**
 * Atualiza os dados de identificação e contato de uma barbearia já cadastrada.
 * Não altera slug, notificações nem catálogo. A barbearia padrão (`/`) não pode ser desativada.
 */
export async function atualizarBarbeariaPlataforma(
  barbeariaId: string,
  entrada: EdicaoBarbeariaInput,
  ator: string,
): Promise<Resultado<Barbearia>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterBarbeariaPorId(barbeariaId)
  if (!atual) return { ok: false, mensagem: 'Barbearia não encontrada.' }

  const nome = entrada.nome.trim()
  const subtitulo = (entrada.subtitulo || '').trim() || nome
  const logoUrl = entrada.logoUrl?.trim() ? entrada.logoUrl.trim() : null
  const telefoneContato = entrada.telefoneContato.trim()
  const endereco = entrada.endereco.trim()

  if (!nome) return { ok: false, mensagem: 'Informe o nome da barbearia.' }
  if (!telefoneContato) return { ok: false, mensagem: 'Informe o telefone de contato.' }
  if (!endereco) return { ok: false, mensagem: 'Informe o endereço da barbearia.' }
  if (logoUrl && !logoUrl.startsWith('/') && !logoUrl.startsWith('https://')) {
    return { ok: false, mensagem: 'O logotipo deve ser um caminho relativo (/...) ou URL https://.' }
  }

  await repositorio.atualizarBarbearia(barbeariaId, {
    nome,
    subtitulo,
    logoUrl,
    ativa: atual.ativa,
  })
  await repositorio.salvarTelefoneContato(barbeariaId, telefoneContato)
  await repositorio.salvarEndereco(barbeariaId, endereco)
  await repositorio.registrarAuditoriaPlataforma({
    ator,
    acao: 'barbearia_editada',
    barbeariaId,
    detalhes: `Dados atualizados: ${nome}`,
  })

  return {
    ok: true,
    valor: { ...atual, nome, subtitulo, logoUrl },
  }
}

/** Ativa ou desativa uma barbearia sem apagar seus dados. Desativada, ela deixa de responder nas rotas públicas e administrativas. */
export async function definirAtivaBarbeariaPlataforma(
  barbeariaId: string,
  ativa: boolean,
  ator: string,
): Promise<Resultado<Barbearia>> {
  const repositorio = obterRepositorio()
  const atual = await repositorio.obterBarbeariaPorId(barbeariaId)
  if (!atual) return { ok: false, mensagem: 'Barbearia não encontrada.' }

  if (!ativa && barbeariaId === BARBEARIA_PADRAO_ID) {
    return {
      ok: false,
      mensagem: 'A João Guilherme Barbearia (rota /) não pode ser desativada pela plataforma.',
    }
  }

  await repositorio.atualizarBarbearia(barbeariaId, {
    nome: atual.nome,
    subtitulo: atual.subtitulo,
    logoUrl: atual.logoUrl,
    ativa,
  })
  await repositorio.registrarAuditoriaPlataforma({
    ator,
    acao: ativa ? 'barbearia_ativada' : 'barbearia_desativada',
    barbeariaId,
    detalhes: ativa ? `Barbearia ativada (${atual.nome})` : `Barbearia desativada (${atual.nome})`,
  })
  return { ok: true, valor: { ...atual, ativa } }
}

/**
 * Redefine a senha de um administrador da barbearia. Grava somente o hash scrypt.
 * Nunca grava ou registra senhas, hashes ou chaves em auditoria/logs.
 */
export async function redefinirSenhaAdminPlataforma(
  barbeariaId: string,
  usuarioId: string,
  novaSenha: string,
  ator: string,
): Promise<Resultado<null>> {
  const erroSenha = validarSenhaAdmin(novaSenha)
  if (erroSenha) {
    return { ok: false, mensagem: erroSenha }
  }

  const repositorio = obterRepositorio()
  const usuarios = await repositorio.listarUsuariosAdmin(barbeariaId)
  const alvo = usuarios.find((u) => u.id === usuarioId)
  if (!alvo) return { ok: false, mensagem: 'Administrador não encontrado nesta barbearia.' }

  await repositorio.atualizarSenhaUsuarioAdmin(barbeariaId, usuarioId, gerarHashSenha(novaSenha))
  await repositorio.registrarAuditoriaPlataforma({
    ator,
    acao: 'admin_senha_redefinida',
    barbeariaId,
    detalhes: `Senha redefinida para o administrador ${alvo.email}`,
  })
  return { ok: true, valor: null }
}

/**
 * Cadastra uma nova barbearia real para piloto sob controle do administrador da plataforma.
 * Garantias:
 * - Slug único, válido e não reservado.
 * - `ficticia = false`, `notificacoesAtivas = false`, `ativa = true`.
 * - Não herda catálogo, telefone, endereço nem credenciais de demonstração.
 * - Primeiro administrador gravado com senha em hash `scrypt` (papel `dono`).
 */
export async function cadastrarBarbeariaOnboarding(
  entrada: OnboardingBarbeariaInput,
  ator: string,
): Promise<Resultado<Barbearia>> {
  const slug = entrada.slug.trim().toLowerCase()
  if (!slugValido(slug) || slug.length < 3 || slug.length > 60) {
    return {
      ok: false,
      mensagem: 'Slug inválido. Use de 3 a 60 caracteres com letras minúsculas, números e hífen.',
    }
  }
  if (SLUGS_RESERVADOS.has(slug)) {
    return { ok: false, mensagem: `O slug "${slug}" é reservado pela plataforma.` }
  }

  const nome = entrada.nome.trim()
  const subtitulo = (entrada.subtitulo || '').trim() || nome
  const logoUrl = entrada.logoUrl?.trim() ? entrada.logoUrl.trim() : null
  const telefoneContato = entrada.telefoneContato.trim()
  const endereco = entrada.endereco.trim()
  const intervaloMinutos = Number(entrada.intervaloMinutos ?? INTERVALO_MINUTOS)

  if (!nome) return { ok: false, mensagem: 'Informe o nome da barbearia.' }
  if (!telefoneContato) return { ok: false, mensagem: 'Informe o telefone de contato da barbearia.' }
  if (!endereco) return { ok: false, mensagem: 'Informe o endereço da barbearia.' }
  if (!Number.isInteger(intervaloMinutos) || intervaloMinutos < 10 || intervaloMinutos > 120) {
    return { ok: false, mensagem: 'O intervalo de agenda deve ser entre 10 e 120 minutos.' }
  }
  if (logoUrl && !logoUrl.startsWith('/') && !logoUrl.startsWith('https://')) {
    return { ok: false, mensagem: 'O logotipo deve ser um caminho relativo (/...) ou URL https://.' }
  }

  // Validação do expediente
  const expediente = {} as Configuracao['expediente']
  let algumDiaAberto = false
  for (const dia of ORDEM_DIAS) {
    const bloco = entrada.expediente?.[dia]
    if (!bloco || !bloco.aberto) {
      expediente[dia] = { aberto: false, inicio: null, fim: null }
      continue
    }
    if (!bloco.inicio || !bloco.fim) {
      return { ok: false, mensagem: `Informe o início e o fim de ${ROTULO_DIA[dia]}.` }
    }
    if (minutosDoHorario(bloco.inicio) >= minutosDoHorario(bloco.fim)) {
      return { ok: false, mensagem: `O fim de ${ROTULO_DIA[dia]} precisa ser depois do início.` }
    }
    algumDiaAberto = true
    expediente[dia] = { aberto: true, inicio: bloco.inicio, fim: bloco.fim }
  }
  if (!algumDiaAberto) {
    return { ok: false, mensagem: 'Mantenha pelo menos um dia aberto no expediente.' }
  }

  // Validação do catálogo inicial (serviços e profissionais)
  if (!Array.isArray(entrada.servicos) || entrada.servicos.length === 0) {
    return { ok: false, mensagem: 'Cadastre pelo menos um serviço inicial.' }
  }
  const servicos: Servico[] = []
  for (let i = 0; i < entrada.servicos.length; i++) {
    const item = entrada.servicos[i]
    const nomeSvc = item.nome.trim()
    if (!nomeSvc) return { ok: false, mensagem: `Informe o nome do serviço #${i + 1}.` }
    if (!Number.isInteger(item.duracaoMinutos) || item.duracaoMinutos < 15 || item.duracaoMinutos > 240) {
      return {
        ok: false,
        mensagem: `A duração de "${nomeSvc}" deve ser um número inteiro entre 15 e 240 minutos.`,
      }
    }
    if (!Number.isFinite(item.preco) || item.preco <= 0) {
      return { ok: false, mensagem: `Informe um preço válido para "${nomeSvc}".` }
    }
    servicos.push({
      id: gerarIdItem('svc', nomeSvc, i),
      nome: nomeSvc,
      duracaoMinutos: item.duracaoMinutos,
      preco: Number(item.preco),
      ativo: true,
    })
  }

  if (!Array.isArray(entrada.profissionais) || entrada.profissionais.length === 0) {
    return { ok: false, mensagem: 'Cadastre pelo menos um profissional inicial.' }
  }
  const profissionais: Profissional[] = []
  for (let i = 0; i < entrada.profissionais.length; i++) {
    const nomeProf = entrada.profissionais[i].nome.trim()
    if (!nomeProf) return { ok: false, mensagem: `Informe o nome do profissional #${i + 1}.` }
    profissionais.push({
      id: gerarIdItem('pro', nomeProf, i),
      nome: nomeProf,
      ativo: true,
    })
  }

  // Validação do primeiro administrador
  const adminNome = entrada.admin?.nome?.trim() ?? ''
  const adminEmail = entrada.admin?.email?.trim().toLowerCase() ?? ''
  const adminSenha = entrada.admin?.senha ?? ''

  if (!adminNome) return { ok: false, mensagem: 'Informe o nome do primeiro administrador.' }
  if (!REGEX_EMAIL.test(adminEmail)) {
    return { ok: false, mensagem: 'Informe um e-mail válido para o primeiro administrador.' }
  }
  const erroSenha = validarSenhaAdmin(adminSenha)
  if (erroSenha) {
    return { ok: false, mensagem: erroSenha }
  }

  const repositorio = obterRepositorio()
  const existente = await repositorio.obterBarbeariaPorSlug(slug)
  if (existente) {
    return { ok: false, mensagem: `Já existe uma barbearia cadastrada com o slug "${slug}".` }
  }

  const barbearia: Barbearia = {
    id: slug,
    slug,
    nome,
    subtitulo,
    logoUrl,
    ficticia: false,
    notificacoesAtivas: false,
    ativa: true,
  }

  try {
    const criada = await repositorio.criarBarbeariaOnboarding({
      barbearia,
      intervaloMinutos,
      telefoneContato,
      endereco,
      expediente,
      servicos,
      profissionais,
      admin: {
        email: adminEmail,
        nome: adminNome,
        senhaHash: gerarHashSenha(adminSenha),
        papel: 'dono',
      },
    })
    await repositorio.registrarAuditoriaPlataforma({
      ator,
      acao: 'barbearia_criada',
      barbeariaId: criada.id,
      detalhes: `Barbearia criada: ${criada.nome} (/b/${criada.slug})`,
    })
    return { ok: true, valor: criada }
  } catch (erro) {
    if (erro instanceof ErroSlugDuplicado) {
      return { ok: false, mensagem: `Já existe uma barbearia cadastrada com o slug "${slug}".` }
    }
    throw erro
  }
}
