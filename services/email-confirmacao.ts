import 'server-only'

import {
  confirmacaoEmailConfigurada,
  gerarTokenConfirmacaoEmail,
  montarUrlConfirmacaoEmail,
  verificarTokenConfirmacaoEmail,
} from '@/lib/confirmacao-email'
import { enviarEmailTransacional, envioEmailConfigurado } from '@/lib/email/enviar'
import { montarEmailConfirmacaoCadastro } from '@/lib/email/templates/confirmacao-cadastro'
import type { Resultado, SolicitacaoCadastro } from '@/models/tipos'
import { obterRepositorio } from '@/storage'

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

async function despacharLinkConfirmacao(solicitacao: SolicitacaoCadastro): Promise<void> {
  if (!confirmacaoEmailConfigurada()) {
    throw new Error(
      'Confirmação de e-mail indisponível: configure EMAIL_CONFIRM_SECRET, ADMIN_SESSION_SECRET ou PLATFORM_ADMIN_SECRET (mín. 32 caracteres).',
    )
  }
  if (!envioEmailConfigurado()) {
    throw new Error(
      'Envio de e-mail indisponível: configure RESEND_API_KEY ou SMTP_HOST/SMTP_PORT/EMAIL_FROM.',
    )
  }

  const token = gerarTokenConfirmacaoEmail(solicitacao.id, solicitacao.email)
  const urlConfirmacao = montarUrlConfirmacaoEmail(token)
  const mensagem = montarEmailConfirmacaoCadastro({
    nomeCliente: solicitacao.nomeResponsavel,
    emailDestino: solicitacao.email,
    urlConfirmacao,
  })

  await enviarEmailTransacional({
    para: solicitacao.email,
    assunto: mensagem.assunto,
    html: mensagem.html,
    texto: mensagem.texto,
  })

  console.info('[email-confirmacao] E-mail enviado para', solicitacao.email)
}

export async function enviarConfirmacaoEmailCadastroServico(
  solicitacaoId: string,
): Promise<Resultado<{ email: string }>> {
  try {
    const repositorio = obterRepositorio()
    const solicitacao = await repositorio.obterSolicitacaoCadastroPorId(solicitacaoId)
    if (!solicitacao) {
      return { ok: false, mensagem: 'Não encontramos sua solicitação de cadastro.' }
    }
    if (solicitacao.emailConfirmado) {
      return {
        ok: false,
        mensagem:
          'Este e-mail já foi confirmado. Você pode continuar o acesso quando a equipe liberar o painel.',
      }
    }

    await despacharLinkConfirmacao(solicitacao)
    return { ok: true, valor: { email: solicitacao.email } }
  } catch (erro) {
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[email-confirmacao] Falha ao reenviar:', mensagemErro)
    return {
      ok: false,
      mensagem: 'Não foi possível reenviar o e-mail agora. Tente novamente em instantes.',
    }
  }
}

export async function atualizarEmailSolicitacaoCadastroServico(
  solicitacaoId: string,
  novoEmail: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const email = novoEmail?.trim().toLowerCase() ?? ''
  if (!REGEX_EMAIL.test(email) || email.length > 160) {
    return { ok: false, mensagem: 'Informe um e-mail válido.' }
  }

  try {
    const repositorio = obterRepositorio()
    const atual = await repositorio.obterSolicitacaoCadastroPorId(solicitacaoId)
    if (!atual) {
      return { ok: false, mensagem: 'Não encontramos sua solicitação de cadastro.' }
    }

    if (atual.email === email) {
      await despacharLinkConfirmacao(atual)
      return { ok: true, valor: atual }
    }

    const atualizada = await repositorio.atualizarEmailSolicitacaoCadastro(solicitacaoId, email)
    await despacharLinkConfirmacao(atualizada)
    return { ok: true, valor: atualizada }
  } catch (erro) {
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[email-confirmacao] Falha ao atualizar e-mail:', mensagemErro)
    if (
      mensagemErro.toLowerCase().includes('já existe') ||
      mensagemErro.toLowerCase().includes('duplic')
    ) {
      return { ok: false, mensagem: 'Já existe um cadastro ou solicitação com este e-mail.' }
    }
    return {
      ok: false,
      mensagem: 'Não foi possível atualizar o e-mail agora. Tente novamente em instantes.',
    }
  }
}

export async function confirmarEmailCadastroPorTokenServico(
  token: string,
): Promise<Resultado<SolicitacaoCadastro>> {
  const payload = verificarTokenConfirmacaoEmail(token ?? '')
  if (!payload) {
    return {
      ok: false,
      mensagem:
        'Este link de confirmação é inválido ou expirou. Solicite um novo e-mail na tela de cadastro.',
    }
  }

  try {
    const repositorio = obterRepositorio()
    const solicitacao = await repositorio.obterSolicitacaoCadastroPorId(payload.solicitacaoId)
    if (!solicitacao) {
      return { ok: false, mensagem: 'Não encontramos a solicitação vinculada a este link.' }
    }
    if (solicitacao.email.trim().toLowerCase() !== payload.email) {
      return {
        ok: false,
        mensagem: 'Este link não corresponde ao e-mail atual da solicitação. Peça um novo envio.',
      }
    }

    if (solicitacao.emailConfirmado) {
      return { ok: true, valor: solicitacao }
    }

    const confirmada = await repositorio.marcarEmailConfirmadoSolicitacaoCadastro(solicitacao.id)
    return { ok: true, valor: confirmada }
  } catch (erro) {
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[email-confirmacao] Falha ao confirmar token:', mensagemErro)
    return {
      ok: false,
      mensagem: 'Não foi possível confirmar o e-mail agora. Tente novamente em instantes.',
    }
  }
}

export async function dispararConfirmacaoAposCadastro(
  solicitacao: SolicitacaoCadastro,
): Promise<void> {
  try {
    await despacharLinkConfirmacao(solicitacao)
  } catch (erro) {
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[email-confirmacao] Cadastro ok, mas falhou o envio do link:', mensagemErro)
  }
}
