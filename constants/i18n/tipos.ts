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
    testeSelo: string
    testeTitulo: string
    testeDescricao: string
    testeCta: string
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
  listaEspera: {
    eyebrow: string
    selo: string
    titulo: string
    descricao: string
    item1: string
    item2: string
    item3: string
  }
  novidades: {
    eyebrow: string
    selo: string
    titulo: string
    descricao: string
    portfolioTitulo: string
    portfolioTexto: string
    upsellTitulo: string
    upsellTexto: string
    retornoTitulo: string
    retornoTexto: string
    qrcodeTitulo: string
    qrcodeTexto: string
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

export type DicionarioAuth = {
  comum: {
    mostrarSenha: string
    ocultarSenha: string
    email: string
    senha: string
    marca: string
    altLogo: string
  }
  cadastro: {
    asideTitulo: string
    asideDescricao: string
    titulo: string
    subtitulo: string
    subtituloEditarEmail: string
    destaque: string
    destaqueEditarEmail: string
    seuNome: string
    placeholderNome: string
    whatsapp: string
    hintTelefone: string
    cpfCnpj: string
    placeholderCpfCnpj: string
    hintCpfCnpj: string
    digiteSenha: string
    senhaPrecisa: string
    req8: string
    reqNumero: string
    reqSimbolo: string
    requisitoOk: string
    requisitoPendente: string
    tenhoCupom: string
    esqueceuSenha: string
    codigoCupom: string
    placeholderCupom: string
    hintCupom: string
    aceitoTermosAntes: string
    termoUso: string
    aceitoTermosMeio: string
    politicaPrivacidade: string
    criarConta: string
    atualizarEmail: string
    enviando: string
    atualizandoEmail: string
    acesseConta: string
    eCadastreOutro: string
    cadastreOutroNegocio: string
    desejaAgendar: string
    agendeServicos: string
    erroNome: string
    erroTelefone: string
    erroCpfCnpj: string
    erroEmail: string
    erroSenha: string
    erroTermos: string
    erroGeral: string
  }
  entrar: {
    asideTitulo: string
    asideDescricao: string
    badge: string
    titulo: string
    descricao: string
    senhaRedefinida: string
    emailConfirmado: string
    esqueciSenha: string
    placeholderSenha: string
    ajudaRecuperacao: string
    emailDaConta: string
    enviando: string
    enviarLink: string
    selecioneBarbearia: string
    acessar: string
    entrando: string
    entrar: string
    aindaNaoTemConta: string
    cadastreSe: string
    desejaAgendar: string
    entrarComoCliente: string
    erroValidacao: string
    erroRecuperacao: string
  }
  confirmarEmail: {
    titulo: string
    descricaoAntes: string
    descricaoDepois: string
    abrirGmail: string
    reenviando: string
    reenviar: string
    trocarEmail: string
    sair: string
    enviandoLink: string
    novoLinkEnviado: string
    erroReenviar: string
    dicaSpam: string
  }
  redefinir: {
    titulo: string
    descricao: string
    novaSenha: string
    confirmarSenha: string
    salvar: string
    salvando: string
    erroMatch: string
    linkIncompleto: string
    linkIncompletoDesc: string
    voltarEntrar: string
  }
}

export type DicionarioVitrine = {
  menu: {
    principal: string
    abrir: string
    fechar: string
    inicio: string
    agendar: string
    meusHorarios: string
    administracao: string
    consultarAria: string
  }
  inicio: {
    demo: string
    redesAria: string
    seuNome: string
    seuTelefone: string
    placeholderTelefone: string
    agendeTitulo: string
    agendeDesc: string
    agendarHorario: string
    estiloTitulo: string
    estiloDesc: string
    consultarHorarios: string
    avaliarTitulo: string
    avaliarDesc: string
    avaliarAtendimento: string
    portfolioTitulo: string
    portfolioDesc: string
    agendarEsseCorte: string
    contato: string
    erroNome: string
    erroTelefone: string
  }
  reserva: {
    buscarServico: string
    buscarAria: string
    carregandoBarbearia: string
    agendaIndisponivelTitulo: string
    agendaIndisponivelDesc: string
    voltarInicio: string
    horarioConfirmado: string
    status: string
    verMeusHorarios: string
    agendarOutro: string
    upsellSelo: string
    upsellTitulo: string
    upsellDescricao: string
    upsellAceitar: string
    upsellRecusar: string
    voltar: string
    servicos: string
    filtrarCategorias: string
    categoriasAria: string
    carregandoServicos: string
    nenhumServico: string
    profissional: string
    escolhaProfissional: string
    carregandoProfissionais: string
    nenhumProfissional: string
    dataHorario: string
    escolhaData: string
    escolhaHorario: string
    carregandoDatas: string
    carregandoHorarios: string
    nenhumHorario: string
    seusDados: string
    nome: string
    telefone: string
    observacoes: string
    whatsappOptIn: string
    confirmar: string
    confirmando: string
    visitante: string
    erroServicos: string
    erroDatas: string
    erroHorarios: string
    erroConfirmar: string
    categorias: Record<'Todos' | 'Cabelo' | 'Barba' | 'Combos' | 'Outros', string>
  }
  consulta: {
    titulo: string
    placeholderTelefone: string
    buscar: string
    vazio: string
    ola: string
    com: string
    cancelar: string
    avaliar: string
    jaAvaliado: string
    voltarInicio: string
    cancelarTitulo: string
    cancelarDesc: string
    cancelarHint: string
    simCancelar: string
    cancelando: string
    manter: string
    falha: string
    visitante: string
  }
  avaliacao: {
    titulo: string
    descricao: string
    comentario: string
    enviar: string
    enviando: string
    erroNota: string
  }
}
