import 'server-only'

import { enviarEmailTransacional, envioEmailConfigurado } from '@/lib/email/enviar'
import { obterUrlPublicaApp } from '@/lib/email/url-publica'
import { montarEmailRedefinicaoSenha } from '@/lib/email/templates/redefinicao-senha'
import { gerarHashSenha } from '@/lib/senha'
import {
  gerarTokenRedefinicaoSenha,
  impressaoSenhasAtivas,
  redefinicaoSenhaConfigurada,
  verificarTokenRedefinicaoSenha,
} from '@/lib/redefinicao-senha'
import type { Resultado } from '@/models/tipos'
import { obterRepositorio } from '@/storage'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MENSAGEM_ENVIO =
  'Se este e-mail tiver acesso ao painel, enviamos um link para redefinir a senha. Ele vale por 1 hora.'
const INTERVALO_REENVIOS_MS = 60_000
const ultimoEnvioPorEmail = new Map<string, number>()

function validarNovaSenha(senha: string): string | null {
  if (senha.length < 8 || !/\d/.test(senha) || !/[^A-Za-z0-9]/.test(senha)) {
    return 'A senha deve ter 8 ou mais caracteres, 1 número e 1 símbolo.'
  }
  return null
}

export async function solicitarRedefinicaoSenhaServico(
  emailInformado: string,
): Promise<Resultado<null>> {
  const email = emailInformado?.trim().toLowerCase() ?? ''
  if (!REGEX_EMAIL.test(email) || email.length > 160) {
    return { ok: false, mensagem: 'Informe um e-mail válido.' }
  }

  try {
    const recente = ultimoEnvioPorEmail.get(email)
    if (recente && Date.now() - recente < INTERVALO_REENVIOS_MS) {
      return { ok: true, valor: null }
    }

    const repositorio = obterRepositorio()
    const contas = (await repositorio.listarUsuariosAdminPorEmail(email)).filter(
      (conta) => conta.ativo,
    )
    if (contas.length === 0) {
      return { ok: true, valor: null }
    }

    if (!redefinicaoSenhaConfigurada() || !envioEmailConfigurado()) {
      return {
        ok: false,
        mensagem: 'Não foi possível enviar o e-mail de redefinição agora. Tente novamente em instantes.',
      }
    }

    const token = gerarTokenRedefinicaoSenha(email, impressaoSenhasAtivas(contas))
    const urlRedefinicao = `${obterUrlPublicaApp()}/redefinir-senha?token=${encodeURIComponent(token)}`
    const mensagem = montarEmailRedefinicaoSenha({
      nomeCliente: contas[0]?.nome ?? '',
      emailDestino: email,
      urlRedefinicao,
    })
    await enviarEmailTransacional({
      para: email,
      assunto: mensagem.assunto,
      html: mensagem.html,
      texto: mensagem.texto,
    })
    ultimoEnvioPorEmail.set(email, Date.now())
    console.info('[redefinicao-senha] E-mail enviado para', email)
    return { ok: true, valor: null }
  } catch (erro) {
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[redefinicao-senha] Falha ao enviar:', mensagemErro)
    return {
      ok: false,
      mensagem: 'Não foi possível enviar o e-mail de redefinição agora. Tente novamente em instantes.',
    }
  }
}

export async function redefinirSenhaPorTokenServico(
  token: string,
  novaSenha: string,
): Promise<Resultado<{ email: string }>> {
  const payload = verificarTokenRedefinicaoSenha(token ?? '')
  if (!payload) {
    return {
      ok: false,
      mensagem: 'Este link é inválido ou expirou. Peça um novo em Esqueci a senha.',
    }
  }

  const erroSenha = validarNovaSenha(novaSenha ?? '')
  if (erroSenha) return { ok: false, mensagem: erroSenha }

  try {
    const repositorio = obterRepositorio()
    const contas = (await repositorio.listarUsuariosAdminPorEmail(payload.email)).filter(
      (conta) => conta.ativo,
    )
    if (contas.length === 0 || impressaoSenhasAtivas(contas) !== payload.impressao) {
      return {
        ok: false,
        mensagem: 'Este link é inválido ou expirou. Peça um novo em Esqueci a senha.',
      }
    }

    const senhaHash = gerarHashSenha(novaSenha)
    for (const conta of contas) {
      await repositorio.atualizarSenhaUsuarioAdmin(conta.barbeariaId, conta.id, senhaHash)
      await repositorio.registrarAuditoriaPlataforma({
        ator: 'redefinicao-senha',
        acao: 'admin_senha_redefinida',
        barbeariaId: conta.barbeariaId,
        detalhes: `Senha redefinida pelo link enviado a ${payload.email}`,
      })
    }

    return { ok: true, valor: { email: payload.email } }
  } catch (erro) {
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[redefinicao-senha] Falha ao gravar nova senha:', mensagemErro)
    return {
      ok: false,
      mensagem: 'Não foi possível redefinir a senha agora. Tente novamente em instantes.',
    }
  }
}

export { MENSAGEM_ENVIO as MENSAGEM_REDEFINICAO_ENVIADA }
