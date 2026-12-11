import type { Metadata } from 'next'
import Link from 'next/link'

import { URL_PRIVACIDADE } from '@/constants/site'

export const metadata: Metadata = {
  title: 'Política de Privacidade | BarberGold Gestão Inteligente',
  description:
    'Política de Privacidade da BarberGold: como tratamos dados de clientes, barbeiros e visitantes no site e na plataforma de agendamento.',
}

type Bloco =
  | { tipo: 'p'; texto: string }
  | { tipo: 'ul'; itens: string[] }
  | { tipo: 'ol'; itens: string[] }
  | { tipo: 'nota'; texto: string }

type Secao = {
  titulo: string
  blocos: Bloco[]
}

const DATA_ATUALIZACAO = '11/12/2026'

const WHATSAPP_ENCARREGADO =
  process.env.NEXT_PUBLIC_BARBERGOLD_WHATSAPP_COMERCIAL?.replace(/\D/g, '') || '5524998179981'

const WHATSAPP_EXIBICAO = (() => {
  const d = WHATSAPP_ENCARREGADO
  if (d.length === 13 && d.startsWith('55')) {
    return `(${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`
  }
  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  }
  return d
})()

const LINK_WHATSAPP_ENCARREGADO = `https://wa.me/${WHATSAPP_ENCARREGADO}?text=${encodeURIComponent(
  'Olá! Gostaria de falar com o responsável de privacidade da BarberGold.',
)}`

const SECOES: Secao[] = [
  {
    titulo: '1. Identificação, abrangência e atualização',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Esta Política de Privacidade descreve como a BarberGold Gestão Inteligente (“BarberGold”, “nós”) trata dados pessoais no site institucional, nas páginas públicas de agendamento das barbearias e no painel administrativo da plataforma.',
      },
      {
        tipo: 'p',
        texto:
          'Responsável pela BarberGold: Mauricio de Assis Silva · CPF: 021.162.977-45 · Endereço: Rua Assembleia de Deus, nº 460, Siderlândia, Volta Redonda/RJ · Contato de privacidade: mauriciosilva213@gmail.com.',
      },
      {
        tipo: 'p',
        texto:
          'Abrangência: uso do site comercial (incluindo /para-barbearias, /cadastro, /planos e /entrar), páginas de clientes e agendamento (/ e /b/[slug]), painel administrativo da barbearia, recursos de comunicação e o assistente virtual Maria, quando habilitados.',
      },
      {
        tipo: 'p',
        texto: `Última atualização: ${DATA_ATUALIZACAO}. Endereço eletrônico oficial da política vigente: ${URL_PRIVACIDADE}.`,
      },
      {
        tipo: 'nota',
        texto:
          'Este documento descreve as práticas operacionais atuais da BarberGold. Em caso de dúvida ou solicitação LGPD, use o canal de privacidade indicado nesta política.',
      },
    ],
  },
  {
    titulo: '2. Quem decide e quem processa os dados',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Em regra, a BarberGold atua como controladora dos dados tratados para operar a plataforma (contas administrativas, infraestrutura, suporte, site institucional e assistente virtual da marca).',
      },
      {
        tipo: 'p',
        texto:
          'Cada barbearia/estabelecimento que utiliza a plataforma pode ser controladora dos dados dos próprios clientes e da equipe, no contexto de agendamentos, cadastro e atendimento do negócio. A BarberGold processa esses dados como operadora para viabilizar o serviço contratado.',
      },
      {
        tipo: 'p',
        texto:
          'Prestadores que processam dados em nome da BarberGold (hospedagem, e-mail, mensageria, analytics ou IA) atuam como operadores ou subprocessadores, nos limites do serviço contratado.',
      },
      {
        tipo: 'ul',
        itens: [
          'Vercel — hospedagem da aplicação e Analytics em produção (operador/infraestrutura).',
          'Supabase — banco de dados e autenticação de infraestrutura (operador).',
          'Resend ou SMTP configurado — e-mails transacionais (confirmação de cadastro, redefinição de senha) (operador).',
          'Meta (WhatsApp Business Platform) — mensageria, quando a barbearia/plataforma integrar a Cloud API (operador de mensagens da Meta; tarifas e conta WhatsApp sob responsabilidade da barbearia, conforme oferta comercial).',
          'OpenAI ou provedor compatível — geração de respostas do assistente Maria, somente quando a chave de modelo estiver configurada no ambiente (operador de IA).',
        ],
      },
    ],
  },
  {
    titulo: '3. Quais dados podem ser tratados',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Tratamos apenas os dados necessários às finalidades abaixo. As categorias dependem do perfil e dos recursos realmente usados.',
      },
      {
        tipo: 'p',
        texto: 'Clientes (agendamento e consulta de horários):',
      },
      {
        tipo: 'ul',
        itens: [
          'nome e telefone informados no agendamento ou na consulta;',
          'serviço(s), profissional, data, horário, duração e observações do agendamento;',
          'status do atendimento (ex.: agendado, concluído, cancelado), quando registrado;',
          'avaliações de atendimento, se o recurso estiver habilitado e for utilizado;',
          'foto do cliente, se o estabelecimento ou o próprio cliente cadastrar esse recurso no painel;',
          'demais dados de cadastro local do cliente no painel (ex.: e-mail, etiquetas, observações), quando preenchidos pela barbearia.',
        ],
      },
      {
        tipo: 'p',
        texto: 'Barbeiros, equipe e administradores:',
      },
      {
        tipo: 'ul',
        itens: [
          'nome, e-mail, senha (armazenada de forma criptografada/hash) e papel (ex.: dono, gerente);',
          'dados de profissionais da agenda (nome, status ativo/inativo) e metadados opcionais cadastrados no painel (especialidade, telefone, e-mail, admissão, acesso);',
          'configurações do negócio (nome, subtítulo, telefone de contato, endereço, expediente, serviços e preços);',
          'dados de onboarding/cadastro da barbearia (nome do responsável, e-mail, telefone, nome do negócio e demais campos do formulário), quando houver solicitação de cadastro.',
        ],
      },
      {
        tipo: 'p',
        texto: 'Visitantes do site e do assistente virtual Maria:',
      },
      {
        tipo: 'ul',
        itens: [
          'mensagens digitadas no chat e respostas geradas;',
          'dados fornecidos no fluxo de qualificação (nome, nome da barbearia, WhatsApp com DDD, cidade e aceite de contato/política), quando o visitante os informar;',
          'dados técnicos de navegação necessários ao funcionamento do site (ex.: logs de servidor e, em produção, métricas do Vercel Analytics), conforme configuração do ambiente.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Não solicitamos dados sensíveis em campos livres. Se algum dado sensível for enviado espontaneamente (chat, formulário ou observação), a BarberGold e a barbearia devem desconsiderar o uso para outras finalidades e, quando possível, excluir ou anonimizar o trecho. Solicitações de remoção: mauriciosilva213@gmail.com (assunto “Privacidade / LGPD”).',
      },
    ],
  },
  {
    titulo: '4. Finalidades e hipóteses legais',
    blocos: [
      {
        tipo: 'p',
        texto:
          'As hipóteses abaixo descrevem a base usada na operação atual da BarberGold, à luz da LGPD. O consentimento não é tratado como base universal.',
      },
      {
        tipo: 'ul',
        itens: [
          'Executar agendamentos, consulta de horários e cadastro do cliente na barbearia — execução de contrato ou procedimentos preliminares (art. 7º, V).',
          'Administrar contas de donos/gerentes e painel da barbearia — execução de contrato (art. 7º, V).',
          'Enviar lembretes e comunicações operacionais sobre horários — execução de contrato e/ou legítimo interesse (art. 7º, V e IX), quando o recurso estiver habilitado pela barbearia.',
          'Atendimento comercial e contato via WhatsApp a partir do assistente Maria — consentimento (art. 7º, I), quando a pessoa aceitar receber contato e a política.',
          'Segurança, prevenção a fraude, auditoria mínima e suporte técnico — legítimo interesse (art. 7º, IX) e cumprimento de obrigação legal, quando aplicável (art. 7º, II).',
          'Melhoria do site e métricas agregadas (Vercel Analytics em produção) — legítimo interesse (art. 7º, IX), limitado a métricas de uso da aplicação.',
          'Cumprimento de obrigações legais e resposta a autoridades — art. 7º, II, quando exigido.',
        ],
      },
    ],
  },
  {
    titulo: '5. WhatsApp, lembretes e comunicações',
    blocos: [
      {
        tipo: 'p',
        texto:
          'A plataforma possui recursos relacionados a WhatsApp e lembretes de retorno/agendamento. A ativação efetiva depende de configuração da barbearia e de integrações habilitadas no ambiente.',
      },
      {
        tipo: 'ul',
        itens: [
          'Lembretes e mensagens operacionais podem usar telefone informado no agendamento ou no cadastro.',
          'No assistente Maria, o visitante pode informar WhatsApp para contato da equipe comercial BarberGold, após o fluxo de perguntas e o aceite desta política. Esses dados abrem uma conversa no WhatsApp comercial e não são gravados automaticamente em banco/CRM da BarberGold.',
          'Mensagens promocionais ou de divulgação só devem ser enviadas quando houver base legal adequada.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Como controlar comunicações: em convites de retorno, a resposta “2” (não quero mais receber) registra opt-out no sistema. Para interromper qualquer contato da BarberGold ou da barbearia, o titular pode escrever para mauriciosilva213@gmail.com (assunto “Privacidade / LGPD”) ou falar pelo WhatsApp comercial. A barbearia também pode atualizar/excluir o cadastro do cliente no painel.',
      },
      {
        tipo: 'p',
        texto:
          'Provedor de mensageria: Meta WhatsApp Business Platform (Cloud API), quando integrado. Logs de envio/resposta ficam no banco da plataforma (ex.: status de convite, resposta e opt-out) pelo prazo necessário à operação e à retenção descrita nesta política. Tarifas da Meta são cobradas à parte, conforme a oferta comercial.',
      },
    ],
  },
  {
    titulo: '6. Assistente virtual com inteligência artificial (Maria)',
    blocos: [
      {
        tipo: 'p',
        texto:
          'O assistente virtual Maria é um recurso automatizado disponibilizado no site da BarberGold. Ele se identifica como assistente da equipe BarberGold e pode ajudar com dúvidas sobre a plataforma ou, nas páginas da barbearia, com informações cadastradas (serviços, preços, expediente, endereço e telefone de contato), sem confirmar vagas inventadas nem concluir agendamentos pelo chat.',
      },
      {
        tipo: 'ul',
        itens: [
          'Dados que a pessoa pode inserir: mensagens de texto e, no fluxo comercial, nome, nome da barbearia, WhatsApp, cidade e aceite de contato/política.',
          'Finalidade: atendimento inicial, qualificação de leads e orientação com base em informações autorizadas/cadastradas.',
          'Quando configurada chave de modelo de linguagem (ex.: OpenAI ou provedor compatível), as mensagens podem ser enviadas a esse fornecedor para gerar a resposta. Sem essa configuração, a plataforma pode responder por regras locais a partir do contexto cadastrado.',
          'Fornecedor de IA em produção, quando ativo: OpenAI (ou endpoint compatível indicado nas variáveis do ambiente). O tratamento ocorre nos servidores do provedor, tipicamente fora do Brasil; a BarberGold não autoriza uso das conversas para treinar modelos públicos além do previsto no contrato/política do fornecedor.',
          'Prazo de retenção das conversas na BarberGold: o chat da Maria não é persistido em servidor/banco; permanece na sessão do navegador e é descartado ao encerrá-la.',
          'Leads comerciais: o formulário abre o WhatsApp com os dados preenchidos pelo visitante; a BarberGold não grava automaticamente esse lead em banco próprio. A continuidade do contato fica na conversa do WhatsApp e no atendimento humano.',
          'Atendimento humano: a pessoa pode solicitar falar com a equipe pelos canais oficiais (e-mail/WhatsApp comercial).',
        ],
      },
    ],
  },
  {
    titulo: '7. Cookies, armazenamento local e tecnologias semelhantes',
    blocos: [
      {
        tipo: 'p',
        texto:
          'O site e o painel utilizam tecnologias de armazenamento no navegador necessárias ao funcionamento, tais como:',
      },
      {
        tipo: 'ul',
        itens: [
          'cookies/sessão de autenticação administrativa e de plataforma (proteção da sessão);',
          'sessionStorage/localStorage para preferências de interface, avisos dispensados, dados operacionais do painel (ex.: estoque, metadados de equipe, perfil de “Meu negócio”, estado do assistente Maria na sessão) e recursos equivalentes;',
          'Vercel Analytics em ambiente de produção, para métricas de uso do site.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Controles: o usuário pode limpar dados do navegador, bloquear cookies nas configurações do aparelho/navegador e encerrar sessões fazendo logout. Algumas funções do painel podem deixar de funcionar sem armazenamento local.',
      },
      {
        tipo: 'p',
        texto:
          'Não utilizamos, neste momento, banner de cookies (CMP) nem cookies de publicidade de terceiros. Se isso mudar, esta política será atualizada.',
      },
    ],
  },
  {
    titulo: '8. Compartilhamento com prestadores e transferências',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Podemos compartilhar dados com prestadores estritamente necessários à operação, por exemplo:',
      },
      {
        tipo: 'ul',
        itens: [
          'hospedagem e banco de dados (Vercel e Supabase);',
          'envio de e-mails transacionais (Resend ou SMTP configurado);',
          'analytics de produção (Vercel Analytics);',
          'mensageria WhatsApp (Meta), quando a integração estiver ativa;',
          'fornecedor de IA (OpenAI ou compatível), quando a chave de modelo estiver configurada;',
          'a barbearia e seus administradores/profissionais, para execução do atendimento agendado.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'Autoridades públicas poderão receber dados quando houver obrigação legal ou ordem válida.',
      },
      {
        tipo: 'p',
        texto:
          'Transferência internacional: Vercel, Supabase, Meta e OpenAI podem processar dados fora do Brasil. Nesses casos, a BarberGold utiliza prestadores que oferecem salvaguardas contratuais e de segurança compatíveis com a operação (incluindo cláusulas e práticas divulgadas pelos próprios fornecedores), limitando o compartilhamento ao necessário para prestar o serviço.',
      },
    ],
  },
  {
    titulo: '9. Segurança',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Adotamos medidas proporcionais ao risco e ao estágio da plataforma, incluindo: acesso administrativo autenticado, senhas armazenadas com hash, uso de chaves de serviço no servidor (não expostas no navegador), segregação por barbearia (tenant) e comunicação via HTTPS no ambiente publicado.',
      },
      {
        tipo: 'p',
        texto:
          'Ainda não mantemos MFA obrigatório para todos os perfis, monitoramento 24×7 nem testes de invasão periódicos formalizados. Esses controles poderão ser ampliados conforme a evolução da operação.',
      },
      {
        tipo: 'p',
        texto:
          'Em caso de incidente de segurança relevante, a BarberGold avaliará o impacto, contará os titulares e a ANPD quando a lei exigir, e registrará as providências pelo canal mauriciosilva213@gmail.com. Prazo interno de análise inicial: até 72 horas após a ciência do incidente, sempre que for razoável diante da gravidade.',
      },
    ],
  },
  {
    titulo: '10. Retenção, correção, anonimização e exclusão',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Os dados são mantidos pelo tempo necessário às finalidades informadas, à operação do contrato com a barbearia e ao cumprimento de obrigações legais ou defesa de direitos.',
      },
      {
        tipo: 'ul',
        itens: [
          'Dados de agendamento e cadastro/histórico de clientes da barbearia: prazo operacional de 30 (trinta) dias, contados da data do agendamento ou da última interação cadastral associada ao telefone/cliente naquela barbearia — o que ocorrer por último. Após esse prazo, os dados ficam elegíveis à exclusão ou anonimização, salvo solicitação lícita de eliminação antecipada, obrigação legal, exercício regular de direitos ou regra contratual diversa com a barbearia.',
          'Contas administrativas da barbearia e da plataforma: enquanto a conta/barbearia estiver ativa e pelo período adicional eventualmente exigido por lei ou contrato.',
          'Conversas do assistente virtual Maria: não são gravadas em banco da BarberGold; permanecem apenas na sessão do navegador e são descartadas ao encerrar a sessão/aba. Dados enviados pelo visitante ao WhatsApp comercial seguem o tratamento da conversa naquele canal.',
          'Logs técnicos e analytics de infraestrutura: conforme prazo do provedor de hospedagem/monitoramento utilizado em produção, limitado ao necessário para segurança e operação.',
        ],
      },
      {
        tipo: 'p',
        texto:
          'A política de 30 dias para agenda e cadastro de clientes é a regra operacional padrão da BarberGold. A exclusão/anonimização automática roda em rotina diária no servidor (agendamentos vencidos são removidos; avaliações antigas são anonimizadas) e, no painel, ao abrir a listagem de clientes (cadastros e metadados locais sem atividade recente). Correção e atualização podem ser solicitadas pelos canais desta política ou, quando disponível, feitas no próprio painel pela barbearia. A eliminação pode encontrar limites legais (ex.: obrigação de guarda, exercício regular de direitos).',
      },
    ],
  },
  {
    titulo: '11. Direitos dos titulares (LGPD)',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Nos termos da LGPD, você pode solicitar, entre outros: confirmação da existência de tratamento; acesso; correção de dados incompletos, inexatos ou desatualizados; anonimização, bloqueio ou eliminação de dados desnecessários ou excessivos; portabilidade, quando aplicável; informação sobre compartilhamentos; informação sobre a possibilidade de não consentir e consequências; revogação do consentimento.',
      },
      {
        tipo: 'p',
        texto:
          'Canal prático: mauriciosilva213@gmail.com (assunto “Privacidade / LGPD”). Poderemos solicitar dados para confirmar a identidade do solicitante. Alguns pedidos podem ser limitados ou recusados nas hipóteses legais (ex.: guarda obrigatória, segredo de negócio, dados de terceiros).',
      },
      {
        tipo: 'p',
        texto:
          'Encarregado (DPO) / responsável de privacidade: Mauricio de Assis Silva · mauriciosilva213@gmail.com · WhatsApp: ' +
          WHATSAPP_EXIBICAO +
          '.',
      },
    ],
  },
  {
    titulo: '12. Crianças e adolescentes',
    blocos: [
      {
        tipo: 'p',
        texto:
          'A plataforma é voltada a estabelecimentos de beleza/barbearia e a usuários com capacidade para contratar ou ser representados adequadamente. Não direcionamos o serviço, de forma deliberada, à coleta de dados de crianças.',
      },
      {
        tipo: 'p',
        texto:
          'Se um responsável legal utilizar a plataforma para agendar atendimento de menor, deve fornecer apenas os dados necessários (em geral nome e telefone de contato do responsável) e garantir a legitimidade do cadastro. Não há fluxo específico de consentimento parental automatizado; o tratamento segue a finalidade de agendamento e a retenção desta política.',
      },
    ],
  },
  {
    titulo: '13. Alterações, contato e canal de privacidade',
    blocos: [
      {
        tipo: 'p',
        texto:
          'Esta Política pode ser atualizada para refletir mudanças legais, operacionais ou de produto. A versão vigente permanece publicada em /privacidade. Alterações relevantes poderão ser comunicadas pelos canais da plataforma, quando adequado.',
      },
      {
        tipo: 'p',
        texto:
          'Contato BarberGold / privacidade: mauriciosilva213@gmail.com · WhatsApp comercial: ' +
          WHATSAPP_EXIBICAO +
          ' · Endereço: Rua Assembleia de Deus, nº 460, Siderlândia, Volta Redonda/RJ.',
      },
    ],
  },
]

export default function PaginaPoliticaDePrivacidade() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <article className="flex flex-col">
        <header className="px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
            <div className="flex flex-wrap gap-3 text-xs">
              <Link href="/cadastro" className="w-fit text-brand-gold hover:underline">
                ← Voltar para o cadastro
              </Link>
              <Link href="/para-barbearias" className="w-fit text-muted-foreground hover:text-brand-gold hover:underline">
                Página BarberGold
              </Link>
            </div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Política de Privacidade
            </h1>
            <p className="text-xs text-muted-foreground">Atualizada em {DATA_ATUALIZACAO}</p>
            <p className="pt-2 text-sm leading-relaxed text-muted-foreground">
              A BarberGold respeita a sua privacidade. Este documento explica quais dados pessoais
              podem ser tratados no site e na plataforma de agendamento, para quais finalidades,
              com quem podem ser compartilhados e como exercer seus direitos, conforme a Lei Geral
              de Proteção de Dados Pessoais (LGPD).
            </p>
          </div>
        </header>

        {SECOES.map((secao, indice) => {
          const destacada = indice % 2 === 0
          return (
            <section
              key={secao.titulo}
              className={
                destacada
                  ? 'border-y border-border/50 bg-card/70 px-4 py-8 sm:px-6 lg:px-8'
                  : 'bg-background px-4 py-8 sm:px-6 lg:px-8'
              }
            >
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  {secao.titulo}
                </h2>
                {secao.blocos.map((bloco, blocoIndice) => {
                  if (bloco.tipo === 'p') {
                    return (
                      <p
                        key={`${secao.titulo}-p-${blocoIndice}`}
                        className="text-sm leading-relaxed text-muted-foreground"
                      >
                        {bloco.texto}
                      </p>
                    )
                  }
                  if (bloco.tipo === 'nota') {
                    return (
                      <p
                        key={`${secao.titulo}-nota-${blocoIndice}`}
                        className="rounded-lg border border-brand-gold/25 bg-brand-gold/10 px-3 py-2 text-sm leading-relaxed text-foreground"
                      >
                        {bloco.texto}
                      </p>
                    )
                  }
                  if (bloco.tipo === 'ol') {
                    return (
                      <ol
                        key={`${secao.titulo}-ol-${blocoIndice}`}
                        className="ml-5 list-decimal space-y-1 text-sm leading-relaxed text-muted-foreground"
                      >
                        {bloco.itens.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ol>
                    )
                  }
                  return (
                    <ul
                      key={`${secao.titulo}-ul-${blocoIndice}`}
                      className="ml-5 list-disc space-y-1 text-sm leading-relaxed text-muted-foreground"
                    >
                      {bloco.itens.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )
                })}
              </div>
            </section>
          )
        })}

        <footer className="border-t border-border px-3 py-4 sm:px-4">
          <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3 text-left">
              <img
                src="/brand/barbergold-icon.png"
                alt="BarberGold"
                className="h-16 w-16 shrink-0 rounded-full object-cover"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-heading text-sm font-semibold tracking-tight text-foreground">
                  BarberGold Gestão Inteligente
                </p>
                <p className="text-xs text-muted-foreground">
                  Todos os direitos reservados. © 2026 BarberGold.
                </p>
              </div>
            </div>

            <a
              href={LINK_WHATSAPP_ENCARREGADO}
              target="_blank"
              rel="noopener noreferrer"
              className="font-heading inline-flex shrink-0 items-center justify-center gap-2 self-center rounded-full bg-brand-gold px-4 py-2.5 text-xs font-bold tracking-wide text-[#111] uppercase shadow-sm transition hover:bg-brand-gold-metallic focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-4 fill-none stroke-current stroke-2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.72 13.06c-.28-.14-1.64-.81-1.9-.9-.25-.1-.44-.14-.62.14-.18.27-.71.9-.87 1.08-.16.18-.32.2-.6.07-.28-.14-1.17-.43-2.23-1.37-.82-.73-1.38-1.64-1.54-1.92-.16-.27-.02-.42.12-.56.13-.12.28-.32.42-.48.14-.16.18-.27.28-.45.09-.18.05-.34-.02-.48-.07-.14-.62-1.5-.85-2.05-.22-.53-.45-.46-.62-.47h-.53c-.18 0-.48.07-.73.34-.25.27-.96.94-.96 2.3s.98 2.66 1.12 2.84c.14.18 1.93 2.95 4.67 4.14.65.28 1.16.45 1.56.57.65.2 1.25.18 1.72.11.52-.08 1.64-.67 1.87-1.32.23-.65.23-1.2.16-1.32-.07-.11-.25-.18-.53-.32Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20.52 3.48A11.86 11.86 0 0 0 12.05 1C5.96 1 1.02 5.94 1.02 12.03c0 1.95.51 3.85 1.48 5.53L1 23l5.6-1.47a11.97 11.97 0 0 0 5.45 1.39h.01c6.09 0 11.03-4.94 11.03-11.03 0-2.94-1.15-5.71-3.57-7.41Z"
                />
              </svg>
              Falar com o encarregado
            </a>

            <nav
              aria-label="Rodapé"
              className="flex shrink-0 flex-row items-center justify-end gap-3 text-sm font-medium"
            >
              <Link href="/termos" className="text-muted-foreground hover:text-brand-gold hover:underline">
                Termos de Uso
              </Link>
              <span aria-hidden="true" className="font-bold text-muted-foreground/70">
                ·
              </span>
              <Link
                href="/para-barbearias"
                className="text-muted-foreground hover:text-brand-gold hover:underline"
              >
                Home
              </Link>
            </nav>
          </div>
        </footer>
      </article>
    </main>
  )
}
