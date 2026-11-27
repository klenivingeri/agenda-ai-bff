/**
 * Telefone como o cliente digita no Brasil -> só dígitos com código do país, ou `null` se não dá para entender.
 * 10 ou 11 dígitos (DDD + número) ganham o 55; 12 a 15 dígitos já são tomados como completos.
 * Exemplo: `normalizarTelefone('(11) 99999-8888')` é "5511999998888".
 */
export function normalizarTelefone(digitado: string): string | null {
  const digitos = digitado.replace(/\D/g, '')
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`
  return digitos.length >= 12 && digitos.length <= 15 ? digitos : null
}

/**
 * Telefone guardado (só dígitos) -> texto legível. Número brasileiro de 12 ou 13 dígitos vira "(11) 99999-8888"; outro formato volta como veio.
 * Exemplo: `formatarTelefone('5511999998888')` é "(11) 99999-8888".
 */
export function formatarTelefone(digitos: string): string {
  const brasileiro = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(digitos)
  return brasileiro ? `(${brasileiro[1]}) ${brasileiro[2]}-${brasileiro[3]}` : digitos
}
