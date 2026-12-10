/**
 * Gera um PDF baixável via janela tipografada + Salvar como PDF.
 * Sem dependência de html2canvas/jspdf.
 */
export function baixarPdfHtml(entrada: {
  titulo: string
  nomeArquivo: string
  corpoHtml: string
}): { ok: true } | { ok: false; mensagem: string } {
  if (typeof window === 'undefined') {
    return { ok: false, mensagem: 'Exportação PDF disponível apenas no navegador.' }
  }

  const nomeBase = entrada.nomeArquivo.replace(/\.pdf$/i, '').trim() || 'relatorio'
  const tituloSeguro = entrada.titulo.replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>${nomeBase}</title>
  <style>
    @page { margin: 16mm; }
    body { font-family: Georgia, "Times New Roman", serif; color: #111; margin: 0; padding: 24px; }
    h1 { font-size: 20px; margin: 0 0 6px; }
    .meta { margin: 0 0 18px; color: #555; font-size: 12px; }
    h2 { font-size: 14px; margin: 22px 0 8px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border-bottom: 1px solid #ddd; padding: 8px 4px; text-align: left; font-size: 13px; }
    th.num, td.num, td:last-child.num, th:last-child.num { text-align: right; }
    .kpi { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0 8px; }
    .kpi article { border: 1px solid #e5e5e5; padding: 10px 12px; border-radius: 8px; }
    .kpi p { margin: 0; font-size: 11px; color: #666; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi strong { display: block; margin-top: 6px; font-size: 16px; color: #111; }
    .aviso { margin-top: 24px; font-size: 11px; color: #666; }
    @media print {
      body { padding: 0; }
      .kpi { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  </style>
</head>
<body>
  <h1>${tituloSeguro}</h1>
  <p class="meta">BarberGold · gerado em ${new Date().toLocaleString('pt-BR')}</p>
  ${entrada.corpoHtml}
  <p class="aviso">Documento gerado pelo painel BarberGold. Use “Salvar como PDF” na impressão.</p>
  <script>
    window.onload = function () {
      document.title = ${JSON.stringify(nomeBase)};
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`

  const janela = window.open('', '_blank', 'noopener,noreferrer,width=920,height=1000')
  if (!janela) {
    return {
      ok: false,
      mensagem: 'Permita pop-ups para baixar o PDF (Salvar como PDF na impressão).',
    }
  }
  janela.document.open()
  janela.document.write(html)
  janela.document.close()
  return { ok: true }
}

export function celulaPdf(valor: string | number): string {
  return String(valor).replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
