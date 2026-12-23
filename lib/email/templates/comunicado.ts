import 'server-only'

import { obterUrlPublicaApp, urlAssetPublico } from '@/lib/email/url-publica'

export type DadosEmailComunicado = {
  nomeCliente: string
  emailDestino: string
  assunto: string
  corpo: string
  urlDescadastro?: string
}

function escaparHtml(valor: string): string {
  return valor
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function primeiroNome(nomeCompleto: string): string {
  const limpo = nomeCompleto.trim()
  if (!limpo) return 'tudo bem'
  return limpo.split(/\s+/)[0] ?? limpo
}

export function montarEmailComunicado(dados: DadosEmailComunicado): {
  assunto: string
  html: string
  texto: string
} {
  const nome = primeiroNome(dados.nomeCliente)
  const email = dados.emailDestino.trim().toLowerCase()
  const corpo = dados.corpo.replaceAll('{nome}', nome).trim()
  const assunto = dados.assunto.replaceAll('{nome}', nome).trim()
  const urlEntrar = `${obterUrlPublicaApp()}/entrar`
  const logoUrl = urlAssetPublico('/brand/barbergold-logo-horizontal.png')
  const emailSeguro = escaparHtml(email)

  const paragrafos = corpo
    .split(/\n{2,}/)
    .map((bloco) => bloco.trim())
    .filter(Boolean)
    .map(
      (bloco) =>
        `<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#C8C1B7;padding:0 0 14px;">${escaparHtml(bloco).replaceAll('\n', '<br />')}</td></tr>`,
    )
    .join('\n')

  const texto = [
    corpo,
    '',
    `Acessar meu painel: ${urlEntrar}`,
    '',
    'BarberGold · Gestão Inteligente',
    ...(dados.urlDescadastro
      ? [`Não quer mais receber estes comunicados? ${dados.urlDescadastro}`]
      : []),
  ].join('\n')

  const linkDescadastro = dados.urlDescadastro
    ? `<br /><a href="${escaparHtml(dados.urlDescadastro)}" style="color:#EBA33C;text-decoration:underline;">Não quero mais receber estes comunicados</a>`
    : ''

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escaparHtml(assunto)}</title>
</head>
<body style="margin:0;padding:0;background-color:#302D2B;color:#F6F2EA;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#302D2B;width:100%;">
    <tr>
      <td align="center" style="padding:28px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;">
          <tr>
            <td align="center" style="padding:0 0 20px;">
              <img src="${logoUrl}" alt="BarberGold Gestão Inteligente" width="180" style="display:block;width:180px;max-width:70%;height:auto;border:0;" />
            </td>
          </tr>
          <tr>
            <td style="background-color:#3A3634;border:1px solid rgba(246,242,234,0.12);border-radius:20px;padding:28px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#F6F2EA;font-weight:700;padding:0 0 18px;">
                    ${escaparHtml(assunto)}
                  </td>
                </tr>
                ${paragrafos}
                <tr>
                  <td align="center" style="padding:8px 0 4px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="center" bgcolor="#EBA33C" style="border-radius:999px;">
                          <a href="${escaparHtml(urlEntrar)}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;color:#262321;text-decoration:none;border-radius:999px;background-color:#EBA33C;">
                            Acessar meu painel
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;color:#A79F95;">
              BarberGold · Gestão Inteligente<br />
              Você recebeu esta mensagem porque criou uma conta com ${emailSeguro}.${linkDescadastro}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { assunto, html, texto }
}
