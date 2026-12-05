import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Política de Privacidade | BarberGold Gestão Inteligente',
  description: 'Saiba como a BARBERGOLD trata seus dados pessoais na plataforma.',
}

const SECOES: { titulo: string; paragrafos?: string[]; itens?: string[]; paragrafosFinais?: string[] }[] = [
  {
    titulo: '1. Quem é responsável',
    paragrafos: [
      'Responsável pela BARBERGOLD: Mauricio de Assis Silva',
      'CPF: 021.162.977-45',
      'Endereço: Rua Assembleia de Deus, nº 460, Siderlândia, Volta Redonda/RJ',
      'Contato para assuntos de privacidade: mauriciosilva213@gmail.com',
      'Plataforma: [XXXXXXXXXX — inserir endereço eletrônico]',
    ],
  },
  {
    titulo: '2. Quais dados podemos tratar',
    paragrafos: ['Conforme as funções utilizadas, podemos tratar:'],
    itens: [
      'dados de cadastro e contato, como nome, telefone e e-mail;',
      'informações sobre agendamentos, serviços escolhidos, horários e estabelecimento ou profissional selecionado;',
      'mensagens e solicitações enviadas à BARBERGOLD;',
      'dados técnicos de acesso, como endereço IP, tipo de dispositivo, navegador, registros de uso e, se utilizados, cookies.',
    ],
    paragrafosFinais: [
      'Forneça apenas informações necessárias para usar a plataforma. Não envie dados sensíveis em campos de texto livre, salvo quando forem solicitados e houver uma finalidade adequada.',
    ],
  },
  {
    titulo: '3. Para que usamos os dados',
    paragrafos: [
      'Podemos usar os dados para criar e administrar contas, organizar agendamentos, permitir a comunicação entre clientes e estabelecimentos, prestar suporte, manter a segurança, prevenir fraudes, cumprir obrigações legais e melhorar a plataforma.',
      'Mensagens promocionais serão enviadas quando permitido. Você poderá solicitar que deixemos de enviá-las.',
    ],
  },
  {
    titulo: '4. Compartilhamento',
    paragrafos: [
      'Os dados poderão ser compartilhados, conforme necessário, com o estabelecimento ou profissional relacionado ao agendamento, fornecedores que apoiem a operação da plataforma — como hospedagem, comunicação ou pagamentos, se esses recursos forem utilizados — e autoridades quando exigido por lei.',
      'Esses terceiros devem tratar os dados de acordo com suas responsabilidades e a legislação aplicável. Sites e serviços externos acessados por links próprios têm políticas de privacidade independentes.',
    ],
  },
  {
    titulo: '5. Cookies e armazenamento',
    paragrafos: [
      'A plataforma poderá utilizar cookies ou tecnologias semelhantes para permitir seu funcionamento, lembrar preferências e compreender o uso do serviço. Você pode administrar cookies nas configurações do navegador, embora algumas funções possam ser afetadas.',
      'Guardamos os dados pelo tempo necessário para as finalidades informadas e para cumprir obrigações legais ou proteger direitos. Depois, eles poderão ser excluídos ou mantidos de forma anonimizada, quando aplicável.',
    ],
  },
  {
    titulo: '6. Segurança e transferências',
    paragrafos: [
      'Adotamos medidas razoáveis para proteger os dados contra acesso, alteração ou divulgação não autorizados. Nenhum sistema é totalmente livre de riscos; se ocorrer um incidente relevante, serão adotadas as providências cabíveis.',
      'Se fornecedores utilizados pela BARBERGOLD armazenarem ou tratarem dados fora do Brasil, a transferência deverá observar a legislação aplicável.',
    ],
  },
  {
    titulo: '7. Seus direitos e contato',
    paragrafos: [
      'Você pode solicitar confirmação do tratamento, acesso, correção, atualização, anonimização, bloqueio ou eliminação de dados, além de informações sobre compartilhamento e, quando aplicável, revogar consentimento. Para isso, escreva para mauriciosilva213@gmail.com. Poderemos pedir informações para confirmar sua identidade e atender à solicitação nos termos da lei.',
    ],
  },
  {
    titulo: '8. Atualizações',
    paragrafos: [
      'Esta Política poderá ser atualizada. A versão vigente ficará disponível em [XXXXXXXXXX — inserir endereço eletrônico]. Alterações relevantes poderão ser comunicadas pelos canais da plataforma.',
    ],
  },
]

export default function PaginaPoliticaDePrivacidade() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <article className="flex flex-col">
        <header className="px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
            <Link href="/cadastro" className="w-fit text-xs text-brand-gold hover:underline">
              ← Voltar para o cadastro
            </Link>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Política de Privacidade
            </h1>
            <p className="text-xs text-muted-foreground">Atualizada em 04/12/2026</p>
            <p className="pt-2 text-sm leading-relaxed text-muted-foreground">
              A BARBERGOLD respeita a sua privacidade. Esta Política explica quais dados pessoais
              podem ser tratados quando você usa a plataforma, para que são utilizados e como você
              pode exercer seus direitos, conforme a Lei Geral de Proteção de Dados Pessoais (LGPD).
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
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-2.5">
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  {secao.titulo}
                </h2>
                {secao.paragrafos?.map((paragrafo) => (
                  <p key={paragrafo} className="text-sm leading-relaxed text-muted-foreground">
                    {paragrafo}
                  </p>
                ))}
                {secao.itens ? (
                  <ul className="ml-5 list-disc space-y-1 text-sm leading-relaxed text-muted-foreground">
                    {secao.itens.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
                {secao.paragrafosFinais?.map((paragrafo) => (
                  <p key={paragrafo} className="text-sm leading-relaxed text-muted-foreground">
                    {paragrafo}
                  </p>
                ))}
              </div>
            </section>
          )
        })}

        <footer className="border-t border-border px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 text-center">
            <img
              src="/brand/the-barber-co-logo.jpg"
              alt="Logo da plataforma"
              className="h-16 w-16 rounded-full object-cover"
            />
            <p className="font-heading text-sm font-semibold tracking-tight text-foreground">
              BarberGold Gestão Inteligente
            </p>
          </div>
        </footer>
      </article>
    </main>
  )
}
