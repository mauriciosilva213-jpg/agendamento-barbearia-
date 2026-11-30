export function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, '')
}

export function telefoneValido(valor: string): boolean {
  return /^[0-9]{10,11}$/.test(apenasDigitos(valor))
}

export function formatarTelefone(valor: string): string {
  const digitos = apenasDigitos(valor)
  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
  }
  if (digitos.length === 10) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`
  }
  return digitos
}
