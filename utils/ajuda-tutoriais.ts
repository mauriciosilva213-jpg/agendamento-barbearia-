export type CategoriaTutorial =
  | 'agenda'
  | 'financeiro'
  | 'agenda-online'
  | 'equipe'
  | 'pacotes-clube'
  | 'primeiros-passos'

export type TutorialAjuda = {
  id: string
  categoria: CategoriaTutorial
  titulo: string
  resumo: string
  passos: string[]
}

export const CATEGORIAS_TUTORIAL: { id: CategoriaTutorial | 'todos'; rotulo: string }[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'agenda', rotulo: 'Agenda' },
  { id: 'financeiro', rotulo: 'Financeiro' },
  { id: 'agenda-online', rotulo: 'Agenda online' },
  { id: 'equipe', rotulo: 'Equipe' },
  { id: 'pacotes-clube', rotulo: 'Pacotes e clube' },
  { id: 'primeiros-passos', rotulo: 'Primeiros passos' },
]

export const ROTULO_CATEGORIA: Record<CategoriaTutorial, string> = {
  agenda: 'Agenda',
  financeiro: 'Financeiro',
  'agenda-online': 'Agenda online',
  equipe: 'Equipe',
  'pacotes-clube': 'Pacotes e clube',
  'primeiros-passos': 'Primeiros passos',
}

export const TUTORIAIS_AJUDA: TutorialAjuda[] = [
  {
    id: 'ativar-plano',
    categoria: 'primeiros-passos',
    titulo: 'Como ativar o plano e liberar o painel',
    resumo: 'Escolha o plano, confirme o Pix e libere as seções do painel.',
    passos: [
      'Abra Assinatura no menu ou pelo botão Ativar plano no topo.',
      'Escolha o plano que cabe na sua equipe e confirme o interesse.',
      'Pague com Pix e aguarde a confirmação do pagamento.',
      'Depois da liberação, use Início, Agenda e Clientes normalmente.',
    ],
  },
  {
    id: 'cadastrar-servicos',
    categoria: 'primeiros-passos',
    titulo: 'Cadastrar serviços e preços',
    resumo: 'Monte o cardápio de cortes, barba e combos da unidade.',
    passos: [
      'Vá em Serviços no menu de gestão.',
      'Inclua nome, duração e preço de cada atendimento.',
      'Mantenha ativos só os serviços que a unidade oferece hoje.',
      'Eles passam a aparecer na Agenda e na vitrine do cliente.',
    ],
  },
  {
    id: 'montar-equipe',
    categoria: 'equipe',
    titulo: 'Cadastrar profissionais da equipe',
    resumo: 'Defina quem atende e aparece na agenda e na vitrine.',
    passos: [
      'Abra Equipe no menu de gestão.',
      'Cadastre o nome de cada profissional.',
      'Ative apenas quem está atendendo nesta unidade.',
      'Na Agenda, filtre pelo profissional para ver a grade dele.',
    ],
  },
  {
    id: 'definir-expediente',
    categoria: 'primeiros-passos',
    titulo: 'Definir expediente e horários',
    resumo: 'Configure dias abertos, início, fim e pausas.',
    passos: [
      'Entre em Expediente.',
      'Marque os dias de funcionamento e o intervalo de atendimento.',
      'Salve para liberar horários na Agenda e na Agenda online.',
      'O indicador Caixa aberto/fechado no topo segue esse expediente.',
    ],
  },
  {
    id: 'agendar-balcao',
    categoria: 'agenda',
    titulo: 'Agendar um cliente pelo balcão',
    resumo: 'Crie um horário na Agenda com um ou mais serviços.',
    passos: [
      'Abra Agenda e toque em Agendar.',
      'Busque o cliente ou cadastre um novo no balcão.',
      'Escolha data, horário, profissional e os serviços.',
      'Salve o horário. Use Salvar e fechar conta se o atendimento já terminou.',
    ],
  },
  {
    id: 'concluir-atendimento',
    categoria: 'agenda',
    titulo: 'Concluir um atendimento na Agenda',
    resumo: 'Marque o horário como concluído após o serviço.',
    passos: [
      'Na Agenda, localize o bloco do cliente no dia e horário certos.',
      'No card do atendimento Agendado, toque em Concluir.',
      'O status muda para Concluído e entra no Caixa do dia.',
      'Depois disso o cliente pode avaliar em Meus horários.',
    ],
  },
  {
    id: 'guia-agenda',
    categoria: 'agenda',
    titulo: 'Guia detalhado de como usar a agenda da BarberGold',
    resumo: 'Visão do dia, filtros por status e profissional, e ações rápidas.',
    passos: [
      'Use a visão de grade para ver a linha do tempo do dia.',
      'Filtre por Agendados, Concluídos ou Cancelados quando precisar.',
      'Troque o profissional para isolar a grade de cada um.',
      'Conclua, reagende ou acompanhe o histórico pelo card do horário.',
    ],
  },
  {
    id: 'link-vitrine',
    categoria: 'agenda-online',
    titulo: 'Compartilhar o link da vitrine para o cliente agendar',
    resumo: 'Envie o endereço público da unidade para o cliente marcar horário.',
    passos: [
      'Abra Agenda online.',
      'Copie o link principal da vitrine.',
      'Envie pelo WhatsApp ou redes sociais da barbearia.',
      'O cliente acessa, informa nome e telefone e agenda o horário.',
    ],
  },
  {
    id: 'cliente-avaliar',
    categoria: 'agenda-online',
    titulo: 'Como o cliente avalia o atendimento',
    resumo: 'Após o status Concluído, a avaliação aparece em Meus horários.',
    passos: [
      'Conclua o atendimento na Agenda.',
      'Peça ao cliente para abrir Meus horários na vitrine.',
      'Ele consulta o telefone da reserva e toca em Avaliar atendimento.',
      'A nota e o comentário aparecem em Clientes → Avaliações.',
    ],
  },
  {
    id: 'atualizar-cadastro',
    categoria: 'primeiros-passos',
    titulo: 'Atualizar telefone ou dados do cliente',
    resumo: 'Corrija cadastro quando o cliente mudar o número.',
    passos: [
      'Abra Clientes → Listagem.',
      'Localize o cliente e toque em Atualizar cadastro.',
      'Altere nome, telefone ou demais campos e salve.',
      'Os agendamentos daquele cliente sincronizam com o novo contato.',
    ],
  },
  {
    id: 'caixa-do-dia',
    categoria: 'financeiro',
    titulo: 'Acompanhar o Caixa do dia',
    resumo: 'Veja os atendimentos concluídos e o movimento do dia.',
    passos: [
      'Abra Financeiro → Caixa do dia.',
      'Confira os serviços concluídos na data selecionada.',
      'Use a data para revisar dias anteriores quando precisar.',
      'Combine com Concluir na Agenda para alimentar o caixa.',
    ],
  },
  {
    id: 'comissao-equipe',
    categoria: 'equipe',
    titulo: 'Configurar comissão da equipe',
    resumo: 'Defina percentuais por serviço ou profissional.',
    passos: [
      'Em Financeiro, abra Comissionamento (plano com gestão de equipe).',
      'Ajuste a regra por serviço ou por profissional.',
      'Salve e use Acerto da equipe para fechar o período.',
      'Os valores seguem os atendimentos concluídos na Agenda.',
    ],
  },
  {
    id: 'pacotes-vender',
    categoria: 'pacotes-clube',
    titulo: 'Criar e vender pacotes',
    resumo: 'Ofereça sessões em pacote para fidelizar o cliente.',
    passos: [
      'Abra Pacotes no menu de marketing.',
      'Monte o pacote com quantidade, validade e preço.',
      'Vincule ao cliente na venda.',
      'Baixe as sessões conforme os atendimentos forem concluídos.',
    ],
  },
  {
    id: 'clube-assinatura',
    categoria: 'pacotes-clube',
    titulo: 'Ativar o Clube para clientes recorrentes',
    resumo: 'Configure benefícios do clube e acompanhe os membros.',
    passos: [
      'Abra Clube no menu de marketing.',
      'Defina as regras e benefícios do plano do cliente.',
      'Cadastre ou vincule os membros.',
      'Use a Agenda normalmente; o clube aparece no cadastro do cliente.',
    ],
  },
  {
    id: 'whatsapp-lembretes',
    categoria: 'agenda',
    titulo: 'Enviar lembretes e convites pelo WhatsApp',
    resumo: 'Use o painel WhatsApp e os disparos automáticos.',
    passos: [
      'Abra WhatsApp no menu principal.',
      'Envie mensagens manuais pelo wa.me ou acompanhe a automação.',
      'Lembretes saem perto do horário; convites de retorno seguem a regra configurada.',
      'Respostas 1 e 2 do cliente ficam registradas no painel.',
    ],
  },
]

export function filtrarTutoriais(
  tutoriais: TutorialAjuda[],
  opcoes: { busca?: string; categoria?: CategoriaTutorial | 'todos' },
): TutorialAjuda[] {
  const termo = (opcoes.busca ?? '').trim().toLowerCase()
  const categoria = opcoes.categoria ?? 'todos'

  return tutoriais.filter((item) => {
    if (categoria !== 'todos' && item.categoria !== categoria) return false
    if (!termo) return true
    const base = `${item.titulo} ${item.resumo} ${ROTULO_CATEGORIA[item.categoria]}`.toLowerCase()
    return base.includes(termo)
  })
}
