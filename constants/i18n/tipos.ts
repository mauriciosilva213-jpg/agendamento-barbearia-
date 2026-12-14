export const IDIOMAS = ['pt-BR', 'en'] as const

export type Idioma = (typeof IDIOMAS)[number]

export const IDIOMA_PADRAO: Idioma = 'pt-BR'

export const CHAVE_IDIOMA_STORAGE = 'barbergold-idioma'

export type DicionarioComercial = {
  nav: {
    negocios: string
    salao: string
    barbearia: string
    solucoes: string
    essencial: string
    financas: string
    comunicacao: string
    expandir: string
    planos: string
    video: string
    app: string
    faq: string
    experiencias: string
    quemSomos: string
    testeGratis: string
    jaSouCliente: string
    navAria: string
  }
  hero: {
    badge: string
    titulo: string
    descricaoAntes: string
    descricaoDepois: string
    explorarDemo: string
    instalarApp: string
    conhecerPlanos: string
    identidade: string
  }
  video: {
    eyebrow: string
    titulo: string
    descricao: string
  }
  app: {
    badge: string
    titulo: string
    descricao: string
    instalarAgora: string
    jaInstalado: string
    ajudaIos: string
    ajudaAndroid: string
    androidTitulo: string
    androidTexto: string
    iphoneTitulo: string
    iphoneTexto: string
    semCustoTitulo: string
    semCustoTexto: string
  }
  identidade: {
    eyebrow: string
    titulo: string
    descricao: string
    marca: string
    assinatura: string
    isolamento: string
  }
  planos: {
    eyebrow: string
    titulo: string
    descricao: string
    maisPopular: string
    porMes: string
    tenhoInteresse: string
    observacao: string
    interesseWhatsapp: string
  }
  faq: {
    eyebrow: string
    titulo: string
    descricao: string
    itens: Record<string, { pergunta: string; resposta: string }>
  }
  footer: {
    marca: string
    aviso: string
  }
  seletor: {
    aria: string
    pt: string
    en: string
  }
}
