import type { Idioma } from '@/constants/i18n/tipos'

const FRASES_EXATAS: Record<string, string> = {
  'corte masculino': "Men's Haircut",
  'corte de cabelo': 'Haircut',
  'corte social': 'Classic Haircut',
  'corte degrade': 'Fade Haircut',
  'corte degrade navalhado': 'Skin Fade Haircut',
  'degrade navalhado': 'Skin Fade',
  'degrade': 'Fade',
  'corte infantil': "Kids' Haircut",
  'corte feminino': "Women's Haircut",
  'corte maquina': 'Buzz Cut',
  'corte na maquina': 'Buzz Cut',
  'corte tesoura': 'Scissor Cut',
  'corte na tesoura': 'Scissor Cut',
  'corte': 'Haircut',
  'barba completa': 'Full Beard',
  'barba': 'Beard Trim',
  'barba terapia': 'Beard Therapy',
  'barboterapia': 'Beard Therapy',
  'barba modelada': 'Beard Shaping',
  'barba navalhada': 'Straight Razor Shave',
  'pezinho': 'Line Up',
  'acabamento': 'Line Up',
  'acabamento / pezinho': 'Line Up',
  'sobrancelha': 'Eyebrow Trim',
  'design de sobrancelha': 'Eyebrow Shaping',
  'sobrancelha na navalha': 'Razor Eyebrow Shaping',
  'sobrancelha na pinca': 'Tweezer Eyebrow Shaping',
  'hidratacao': 'Hair Hydration',
  'hidratacao capilar': 'Hair Hydration',
  'platinado': 'Platinum Bleach',
  'luzes': 'Highlights',
  'pigmentacao': 'Beard / Hair Tinting',
  'pigmentacao de barba': 'Beard Tinting',
  'selagem': 'Hair Sealing',
  'progressiva': 'Hair Straightening',
  'relaxamento': 'Hair Relaxing',
  'limpeza de pele': 'Facial Cleansing',
  'lavagem': 'Hair Wash',
  'lavagem e finalizacao': 'Wash & Style',
  'finalizacao': 'Styling',
  'combo completo': 'Full Combo',
  'pacote completo': 'Full Package',
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function traduzirParte(parte: string): string {
  const chave = normalizar(parte)
  if (!chave) return parte
  if (FRASES_EXATAS[chave]) return FRASES_EXATAS[chave]

  // Tenta prefixos conhecidos como "Combo Corte + Barba"
  if (chave.startsWith('combo ')) {
    const resto = parte.trim().slice(6).trim()
    const traduzido = traduzirNomeServico(resto, 'en')
    return traduzido !== resto ? `Combo ${traduzido}` : parte.trim()
  }

  return parte.trim()
}

export function traduzirNomeServico(nome: string, idioma: Idioma): string {
  if (idioma !== 'en' || !nome.trim()) return nome

  const chaveExata = normalizar(nome)
  if (FRASES_EXATAS[chaveExata]) return FRASES_EXATAS[chaveExata]

  // Divide combos por "+", "/" ou " e " preservando o separador
  const separadores = /(\s*\+\s*|\s*\/\s*|\s+e\s+)/i
  if (separadores.test(nome)) {
    const partes = nome.split(separadores)
    return partes
      .map((parte, idx) => {
        if (idx % 2 === 1) {
          if (/^\s*\+\s*$/.test(parte)) return ' + '
          if (/^\s*\/\s*$/.test(parte)) return ' / '
          return ' & '
        }
        return traduzirParte(parte)
      })
      .join('')
  }

  return traduzirParte(nome)
}
