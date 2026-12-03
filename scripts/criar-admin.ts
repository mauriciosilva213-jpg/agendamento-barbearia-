/**
 * Cadastra ou atualiza um administrador de uma barbearia (tabela `usuarios_admin`).
 *
 * Uso:
 *   pnpm admin:criar --barbearia <slug> --email <email> --nome "<nome>" --senha <senha> [--papel dono|gerente]
 *
 * Ambiente: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY, carregados pelo
 * `--env-file` do script `admin:criar` (ver package.json). Antes de rodar, confira
 * a URL impressa: ela indica qual banco será alterado.
 *
 * Regras:
 * - A senha é gravada somente como hash scrypt (mesmo formato de lib/senha.ts).
 * - Se o e-mail já existir nessa barbearia, atualiza nome, senha e papel e reativa o usuário.
 * - Não altera nenhuma outra barbearia.
 */
import { randomBytes, scryptSync } from 'node:crypto'
import { parseArgs } from 'node:util'

import { createClient } from '@supabase/supabase-js'

// Parâmetros idênticos aos de lib/senha.ts, para que verificarSenha() aceite o hash gerado aqui.
const ALGORITMO = 'scrypt'
const CUSTO_N = 16384
const BLOCO_R = 8
const PARALELO_P = 1
const TAMANHO_CHAVE = 64

const PAPEIS = ['dono', 'gerente'] as const

function gerarHashSenha(senha: string): string {
  const salt = randomBytes(16)
  const derivada = scryptSync(senha, salt, TAMANHO_CHAVE, { N: CUSTO_N, r: BLOCO_R, p: PARALELO_P })
  return `${ALGORITMO}$${CUSTO_N}$${BLOCO_R}$${PARALELO_P}$${salt.toString('hex')}$${derivada.toString('hex')}`
}

function falhar(mensagem: string): never {
  console.error(`Erro: ${mensagem}`)
  process.exit(1)
}

function lerArgumentos() {
  const { values } = parseArgs({
    options: {
      barbearia: { type: 'string' },
      email: { type: 'string' },
      nome: { type: 'string' },
      senha: { type: 'string' },
      papel: { type: 'string', default: 'dono' },
    },
    strict: true,
  })

  const barbearia = values.barbearia?.trim() ?? ''
  const email = values.email?.trim().toLowerCase() ?? ''
  const nome = values.nome?.trim() ?? ''
  const senha = values.senha ?? ''
  const papel = values.papel?.trim() ?? ''

  if (!/^[a-z0-9-]+$/.test(barbearia)) falhar('informe --barbearia com o slug (letras minúsculas, números e hífen).')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    falhar('e-mail inválido. Use o formato nome@dominio.com (o login do painel exige isso).')
  }
  if (!nome) falhar('informe --nome.')
  if (!senha) falhar('informe --senha.')
  if (!(PAPEIS as readonly string[]).includes(papel)) falhar(`--papel deve ser ${PAPEIS.join(' ou ')}.`)

  return { barbearia, email, nome, senha, papel: papel as (typeof PAPEIS)[number] }
}

async function principal() {
  const args = lerArgumentos()

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) falhar('NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY precisam estar definidas.')

  if (args.senha.length < 8) {
    console.warn('Aviso: senha com menos de 8 caracteres. Troque antes de colocar o sistema em produção.')
  }

  console.log(`Banco alvo: ${url}`)
  const supabase = createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: barbearia, error: erroBarbearia } = await supabase
    .from('barbearias')
    .select('id, nome, ativa')
    .eq('id', args.barbearia)
    .maybeSingle()
  if (erroBarbearia) throw erroBarbearia
  if (!barbearia) falhar(`barbearia "${args.barbearia}" não existe neste banco.`)
  if (!barbearia.ativa) falhar(`barbearia "${args.barbearia}" está inativa.`)

  const { data: existentes, error: erroBusca } = await supabase
    .from('usuarios_admin')
    .select('id, email')
    .eq('barbearia_id', args.barbearia)
  if (erroBusca) throw erroBusca

  const senhaHash = gerarHashSenha(args.senha)
  const dados = {
    nome: args.nome,
    senha_hash: senhaHash,
    papel: args.papel,
    ativo: true,
  }

  const alvo = (existentes ?? []).find((usuario) => usuario.email.trim().toLowerCase() === args.email)

  if (alvo) {
    const { error } = await supabase.from('usuarios_admin').update(dados).eq('id', alvo.id)
    if (error) throw error
    console.log(`Administrador atualizado em "${barbearia.nome}": ${args.email} (${args.papel}).`)
  } else {
    const { error } = await supabase
      .from('usuarios_admin')
      .insert({ barbearia_id: args.barbearia, email: args.email, ...dados })
    if (error) throw error
    console.log(`Administrador criado em "${barbearia.nome}": ${args.email} (${args.papel}).`)
  }
}

principal().catch((erro) => {
  console.error('Falha ao cadastrar administrador:', erro instanceof Error ? erro.message : erro)
  process.exit(1)
})
