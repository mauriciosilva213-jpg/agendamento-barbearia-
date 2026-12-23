export type ItemFaqBarbearia = {
  id: string
  pergunta: string
  resposta: string
}

export const FAQ_BARBEARIAS: ItemFaqBarbearia[] = [
  {
    id: 'migrar-agenda',
    pergunta: 'Consigo migrar da minha agenda atual?',
    resposta:
      'Sim. Você pode importar o cadastro dos clientes por CSV no painel. Serviços, profissionais e horários de funcionamento você configura na própria plataforma e já começa a agenda no mesmo dia. A migração não traz automaticamente a agenda antiga de outros sistemas — só o cadastro de clientes.',
  },
  {
    id: 'teste-gratis',
    pergunta: 'Tem período de teste?',
    resposta:
      'Sim: são {dias} dias grátis com todos os recursos do Gold Premium, sem cartão de crédito. Você cria a conta, confirma o e-mail e já usa o painel. Nesta fase de lançamento o acesso segue liberado sem cobrança; quando a cobrança automática entrar no ar, avisaremos com antecedência.',
  },
  {
    id: 'tempo-configurar',
    pergunta: 'Quanto tempo leva para começar a usar?',
    resposta:
      'A configuração inicial cobre negócio, serviços, profissionais e expediente. Com o básico definido, a barbearia já consegue receber agendamentos no mesmo dia. O tempo depende do tamanho da equipe e da lista de serviços.',
  },
  {
    id: 'plano-um-barbeiro',
    pergunta: 'Tenho só um barbeiro. Qual plano fica?',
    resposta:
      'Com 1 barbeiro no cadastro, a indicação é o Gold Start por R$ 29,90/mês. Se a equipe crescer, o sistema sugere Gold Pro ou Gold Premium conforme a quantidade de profissionais.',
  },
  {
    id: 'whatsapp-tarifas',
    pergunta: 'As mensagens no WhatsApp têm custo extra?',
    resposta:
      'Depende do plano e do tipo de envio. Cotas de mensagens automáticas entram nos planos Pro e Premium; lembretes manuais não consomem a cota. As tarifas da Meta (WhatsApp Business) são cobradas à parte, fora da mensalidade BarberGold.',
  },
]
