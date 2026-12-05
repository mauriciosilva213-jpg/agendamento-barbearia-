import 'server-only'

import { urlAssetPublico } from '@/lib/email/url-publica'

export type DadosEmailConfirmacaoCadastro = {
  nomeCliente: string
  emailDestino: string
  urlConfirmacao: string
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
  if (!limpo) return 'olá'
  return limpo.split(/\s+/)[0] ?? limpo
}

export function montarEmailConfirmacaoCadastro(dados: DadosEmailConfirmacaoCadastro): {
  assunto: string
  html: string
  texto: string
} {
  const nome = dados.nomeCliente.trim() || 'cliente'
  const saudacao = primeiroNome(nome)
  const url = dados.urlConfirmacao.trim()
  const email = dados.emailDestino.trim().toLowerCase()
  const logoUrl = urlAssetPublico('/brand/barbergold-logo-horizontal.png')

  const saudacaoSegura = escaparHtml(saudacao)
  const emailSeguro = escaparHtml(email)
  const urlSegura = escaparHtml(url)

  const assunto = 'Confirme seu e-mail — BarberGold'

  const texto = [
    `Olá, ${saudacao}!`,
    '',
    'Sua conta BarberGold foi criada. Para continuar, confirme o endereço de e-mail associado ao cadastro.',
    '',
    `Confirmar e-mail: ${url}`,
    '',
    'Este link é exclusivo, seguro e válido por 48 horas. Se expirar, volte à tela de confirmação e peça um novo envio.',
    '',
    `Este aviso foi enviado para ${email}.`,
    '',
    'Se você não criou uma conta na BarberGold, ignore este e-mail.',
    '',
    'BarberGold · Gestão Inteligente',
  ].join('\n')

  // Layout table-based para compatibilidade com clientes de e-mail (Gmail, Outlook, Apple Mail).
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escaparHtml(assunto)}</title>
</head>
<body style="margin:0;padding:0;background-color:#302D2B;color:#F6F2EA;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    Confirme seu e-mail para continuar com a BarberGold.
  </div>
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
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#EBA33C;font-weight:700;padding:0 0 12px;">
                    BarberGold
                  </td>
                </tr>
                <tr>
                  <td style="font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#F6F2EA;font-weight:700;padding:0 0 16px;">
                    Confirme seu e-mail
                  </td>
                </tr>
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#C8C1B7;padding:0 0 10px;">
                    Olá, <span style="color:#F6F2EA;font-weight:700;">${saudacaoSegura}</span>!
                  </td>
                </tr>
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#C8C1B7;padding:0 0 22px;">
                    Sua conta foi criada com sucesso. Para continuar e liberar o acesso ao painel, confirme o e-mail
                    <span style="color:#F6F2EA;font-weight:600;">${emailSeguro}</span> clicando no botão abaixo.
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:0 0 22px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td align="center" bgcolor="#EBA33C" style="border-radius:999px;">
                          <a href="${urlSegura}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:700;color:#262321;text-decoration:none;border-radius:999px;background-color:#EBA33C;">
                            Confirmar e-mail
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.55;color:#A79F95;padding:0 0 16px;">
                    Este link é exclusivo, seguro e válido por <span style="color:#F6F2EA;font-weight:600;">48 horas</span>.
                    Se expirar, volte à tela de confirmação do cadastro e solicite um novo envio.
                  </td>
                </tr>
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.55;color:#A79F95;padding:0 0 8px;">
                    Se o botão não funcionar, copie e cole este endereço no navegador:
                  </td>
                </tr>
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;word-break:break-all;padding:0 0 20px;">
                    <a href="${urlSegura}" target="_blank" style="color:#EBA33C;text-decoration:underline;">${urlSegura}</a>
                  </td>
                </tr>
                <tr>
                  <td style="border-top:1px solid rgba(246,242,234,0.12);padding-top:16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.55;color:#A79F95;">
                    Se você não criou uma conta na BarberGold, ignore este e-mail. Nenhuma ação adicional é necessária.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:18px 8px 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.5;color:#A79F95;">
              BarberGold · Gestão Inteligente<br />
              Mensagem automática enviada para ${emailSeguro}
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
