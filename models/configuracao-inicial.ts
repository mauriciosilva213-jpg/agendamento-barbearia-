import type { Configuracao, DiaSemana } from '@/models/tipos'

export const TIPOS_NEGOCIO = [
  'Barbearia',
  'Salão de beleza',
  'Estúdio de unhas',
  'Cílios e sobrancelhas',
  'Estética',
  'Spa e massoterapia',
  'Clínica',
  'Pet shop',
  'Tatuagem',
  'Outro',
] as const

export type TipoNegocio = (typeof TIPOS_NEGOCIO)[number]

export const TAMANHOS_EQUIPE = ['Só eu', '2 a 5', '6 a 10', 'Mais de 10'] as const

export type TamanhoEquipe = (typeof TAMANHOS_EQUIPE)[number]

export const OBJETIVOS_INICIAIS = [
  'Clientes agendando sozinhos',
  'Lembretes no WhatsApp',
  'Mais clientes comparecendo',
  'Organizar a equipe',
  'Controle financeiro',
] as const

export type ObjetivoInicial = (typeof OBJETIVOS_INICIAIS)[number]

export const ETAPAS_CONFIGURACAO_INICIAL = [
  { id: 1, rotulo: 'Negócio' },
  { id: 2, rotulo: 'Local e equipe' },
  { id: 3, rotulo: 'Serviços e horários' },
  { id: 4, rotulo: 'Revisão' },
] as const

export type EtapaConfiguracaoInicial = 1 | 2 | 3 | 4

/** Sugestões principais exibidas na etapa 3. */
export const SUGESTOES_SERVICOS_PRINCIPAIS = [
  'Corte Masculino',
  'Barba Completa',
  'Corte + Barba',
  'Degradê',
  'Corte Infantil',
  'Design de Sobrancelha',
] as const

/** Demais sugestões reveladas em “Ver todas”. */
export const SUGESTOES_SERVICOS_EXTRA = [
  'Corte com Máquina',
  'Pezinho',
  'Pigmentação',
  'Reflexo',
  'Nevou + Corte',
  'Cafanhaque',
  'Hidratação Capilar',
  'Barba + Sobrancelha',
] as const

export interface DadosEtapaNegocio {
  tipoNegocio: TipoNegocio
  nomeNegocio: string
  tamanhoEquipe: TamanhoEquipe
  objetivos: ObjetivoInicial[]
}

export interface ProfissionalInicial {
  id: string
  nome: string
  whatsapp: string
}

export interface DadosEtapaLocalEquipe {
  whatsappClientes: string
  endereco: string
  donoAtende: boolean
  profissionais: ProfissionalInicial[]
}

export interface ServicoInicial {
  id: string
  nome: string
  /** Minutos; null enquanto o usuário não preenche. */
  duracaoMinutos: number | null
  /** Preço em reais; null enquanto o usuário não preenche. */
  preco: number | null
}

export type ExpedienteInicial = Configuracao['expediente']

export interface DadosEtapaServicosHorarios {
  servicos: ServicoInicial[]
  expediente: ExpedienteInicial
}

export interface ConfiguracaoInicial {
  barbeariaId: string
  etapaAtual: EtapaConfiguracaoInicial
  concluida: boolean
  tipoNegocio: TipoNegocio | null
  nomeNegocio: string | null
  tamanhoEquipe: TamanhoEquipe | null
  objetivos: ObjetivoInicial[]
  whatsappClientes: string | null
  endereco: string | null
  donoAtende: boolean
  profissionais: ProfissionalInicial[]
  servicos: ServicoInicial[]
  expediente: ExpedienteInicial | null
  atualizadoEm: string
  criadoEm: string
}

export type { DiaSemana }
