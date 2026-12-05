import 'server-only'

import { CONFIGURACAO_INICIAL, INTERVALO_MINUTOS } from '@/constants/barbearia'
import { abrirSessaoAdmin } from '@/lib/sessao-admin'
import { rotasDaBarbearia } from '@/lib/tenant'
import type { Barbearia, Resultado, SolicitacaoCadastro } from '@/models/tipos'
import { obterRepositorio } from '@/storage'
import { ErroSlugDuplicado } from '@/storage/repositorio'

function nomeExibicaoBarbearia(solicitacao: SolicitacaoCadastro): string {
  const nome = solicitacao.nomeResponsavel.trim()
  if (nome) return `Barbearia de ${nome.split(/\s+/)[0]}`
  return 'Minha Barbearia'
}

function montarSlugDisponivel(base: string, tentativa: number): string {
  if (tentativa <= 1) return base.slice(0, 60)
  const sufixo = `-${tentativa}`
  return `${base.slice(0, Math.max(3, 60 - sufixo.length))}${sufixo}`
}

/**
 * Após o e-mail confirmado, libera o espaço da barbearia (período inicial)
 * e autentica o dono no painel administrativo.
 */
export async function entrarPainelAposConfirmacaoEmailServico(
  solicitacaoId: string,
): Promise<Resultado<{ destino: string }>> {
  const id = solicitacaoId?.trim()
  if (!id) {
    return { ok: false, mensagem: 'Solicitação de cadastro inválida.' }
  }

  const repositorio = obterRepositorio()
  const solicitacao = await repositorio.obterSolicitacaoCadastroPorId(id)
  if (!solicitacao) {
    return { ok: false, mensagem: 'Não encontramos sua solicitação de cadastro.' }
  }
  if (!solicitacao.emailConfirmado) {
    return {
      ok: false,
      mensagem: 'Confirme seu e-mail pelo link enviado antes de entrar no painel.',
    }
  }

  try {
    if (solicitacao.barbeariaId) {
      const usuario = await repositorio.obterUsuarioAdminPorEmail(
        solicitacao.barbeariaId,
        solicitacao.email,
      )
      if (!usuario || !usuario.ativo) {
        return {
          ok: false,
          mensagem:
            'Não encontramos o acesso administrativo desta conta. Fale com o suporte BarberGold.',
        }
      }
      await abrirSessaoAdmin(usuario.barbeariaId, usuario.id)
      const barbearia = await repositorio.obterBarbeariaPorId(usuario.barbeariaId)
      return {
        ok: true,
        valor: { destino: rotasDaBarbearia(barbearia?.slug ?? usuario.barbeariaId).admin },
      }
    }

    const senhaHash = await repositorio.obterSenhaHashSolicitacaoCadastro(solicitacao.id)
    if (!senhaHash) {
      return {
        ok: false,
        mensagem:
          'Não encontramos a senha deste cadastro. Refaça o cadastro ou fale com o suporte BarberGold.',
      }
    }

    const nome = nomeExibicaoBarbearia(solicitacao)
    const baseSlug = solicitacao.slugSugerido || 'barbearia'
    let criada: Barbearia | null = null
    let ultimoErro: unknown = null

    for (let tentativa = 1; tentativa <= 8; tentativa++) {
      const slug = montarSlugDisponivel(baseSlug, tentativa)
      const barbearia: Barbearia = {
        id: slug,
        slug,
        nome,
        subtitulo: 'Agenda BarberGold',
        logoUrl: null,
        ficticia: false,
        notificacoesAtivas: false,
        ativa: true,
      }

      try {
        criada = await repositorio.criarBarbeariaOnboarding({
          barbearia,
          intervaloMinutos: INTERVALO_MINUTOS,
          telefoneContato: solicitacao.telefone,
          endereco: 'A definir no painel',
          expediente: CONFIGURACAO_INICIAL.expediente,
          servicos: [
            {
              id: 'svc-atendimento',
              nome: 'Atendimento',
              duracaoMinutos: 30,
              preco: 50,
              ativo: true,
            },
          ],
          profissionais: [
            {
              id: 'pro-dono',
              nome: solicitacao.nomeResponsavel.trim() || 'Profissional',
              ativo: true,
            },
          ],
          admin: {
            email: solicitacao.email,
            nome: solicitacao.nomeResponsavel.trim() || 'Administrador',
            senhaHash,
            papel: 'dono',
          },
        })
        break
      } catch (erro) {
        ultimoErro = erro
        if (erro instanceof ErroSlugDuplicado) continue
        throw erro
      }
    }

    if (!criada) {
      console.error('[ativacao-conta] Falha ao criar barbearia:', ultimoErro)
      return {
        ok: false,
        mensagem: 'Não foi possível liberar seu painel agora. Tente novamente em instantes.',
      }
    }

    await repositorio.vincularBarbeariaSolicitacaoCadastro(solicitacao.id, criada.id)

    const dono = await repositorio.obterUsuarioAdminPorEmail(criada.id, solicitacao.email)
    if (!dono) {
      return {
        ok: false,
        mensagem:
          'Painel criado, mas o acesso administrativo não foi localizado. Tente entrar pelo login.',
      }
    }

    await abrirSessaoAdmin(dono.barbeariaId, dono.id)
    return { ok: true, valor: { destino: rotasDaBarbearia(criada.slug).admin } }
  } catch (erro) {
    const mensagemErro = erro instanceof Error ? erro.message : String(erro)
    console.error('[ativacao-conta] Falha ao abrir painel:', mensagemErro)
    return {
      ok: false,
      mensagem: 'Não foi possível abrir o painel agora. Tente novamente em instantes.',
    }
  }
}
