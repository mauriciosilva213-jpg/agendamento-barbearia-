import type { Metadata } from 'next'
import Link from 'next/link'

import { URL_PRIVACIDADE, URL_PUBLICA_BARBERGOLD } from '@/constants/site'

export const metadata: Metadata = {
  title: 'Termos de Uso | BarberGold Gestão Inteligente',
  description: 'Leia os Termos de Uso da plataforma BarberGold Gestão Inteligente.',
}

const SECOES: { titulo: string; paragrafos: string[] }[] = [
  {
    titulo: '1. Sobre a BARBERGOLD',
    paragrafos: [
      'A BARBERGOLD é uma plataforma digital voltada ao segmento de barbearia. Conforme os recursos disponíveis, pode permitir que clientes encontrem estabelecimentos e profissionais, agendem serviços e que os estabelecimentos organizem seus atendimentos.',
      'Responsável pela plataforma: Mauricio de Assis Silva',
      'CNPJ/CPF: 021162977-45',
      'Endereço: Rua Assembleia de Deus, nº460 - Siderlandia - Volta Redonda - RJ',
      'Contato: mauriciosilva213@gmail.com',
      `Endereço eletrônico da plataforma: ${URL_PUBLICA_BARBERGOLD}`,
    ],
  },
  {
    titulo: '2. Cadastro e uso da conta',
    paragrafos: [
      'Você deve fornecer informações corretas e manter seus dados atualizados. A conta é pessoal, e você é responsável por proteger seus dados de acesso e pelas atividades realizadas nela. Avise a BARBERGOLD se suspeitar de uso não autorizado.',
      'A plataforma pode suspender ou encerrar contas em caso de fraude, violação destes Termos, uso ilegal ou risco à segurança de usuários e serviços, observada a legislação aplicável.',
    ],
  },
  {
    titulo: '3. Agendamentos e serviços',
    paragrafos: [
      'Os serviços de barbearia são oferecidos e executados pelos estabelecimentos e profissionais responsáveis. Cabe a eles informar preços, horários, condições de atendimento e regras de cancelamento. A BARBERGOLD atua nos limites das funcionalidades que disponibiliza e não substitui o prestador na execução do serviço.',
      'Quando houver pagamentos ou funcionalidades adicionais pela plataforma, preços e condições serão apresentados antes da contratação.',
    ],
  },
  {
    titulo: '4. Dados e privacidade',
    paragrafos: [
      `A BARBERGOLD trata dados pessoais conforme sua Política de Privacidade, disponível em ${URL_PRIVACIDADE}. O uso da plataforma pode envolver o compartilhamento de informações necessárias para agendamentos, atendimento e funcionamento dos recursos escolhidos, conforme a legislação aplicável.`,
    ],
  },
  {
    titulo: '5. Uso permitido e propriedade intelectual',
    paragrafos: [
      'Não é permitido usar a BARBERGOLD para fins ilegais, inserir informações falsas, prejudicar o funcionamento da plataforma, tentar acessar contas ou sistemas sem autorização, ou copiar e explorar seus conteúdos e recursos sem permissão.',
      'Marcas, textos, imagens, programas e demais elementos da BARBERGOLD pertencem aos respectivos titulares. O uso da plataforma não transfere esses direitos ao usuário.',
    ],
  },
  {
    titulo: '6. Disponibilidade e alterações',
    paragrafos: [
      `A BARBERGOLD poderá atualizar funcionalidades e estes Termos. A versão vigente ficará disponível em ${URL_PUBLICA_BARBERGOLD}/termos. A plataforma pode ficar temporariamente indisponível para manutenção ou por fatores fora de seu controle.`,
    ],
  },
  {
    titulo: '7. Contato e disposições finais',
    paragrafos: [
      'Dúvidas ou solicitações podem ser encaminhadas para mauriciosilva213@gmail.com. Estes Termos são aplicados conforme as leis brasileiras, sem afastar os direitos garantidos aos consumidores e titulares de dados.',
    ],
  },
]

export default function PaginaTermosDeUso() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <article className="flex flex-col">
        <header className="px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-2">
            <Link href="/cadastro" className="w-fit text-xs text-brand-gold hover:underline">
              ← Voltar para o cadastro
            </Link>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Termos de Uso
            </h1>
            <p className="text-xs text-muted-foreground">Atualizado em 13/12/2026</p>
            <p className="pt-2 text-sm leading-relaxed text-muted-foreground">
              Estes Termos de Uso regulam o acesso e a utilização da BARBERGOLD. Ao criar uma conta
              ou usar a plataforma, você declara que leu e aceita estas condições. Se não concordar,
              não utilize os serviços.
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
                {secao.paragrafos.map((paragrafo) => (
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
