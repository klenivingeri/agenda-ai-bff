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
 * Telefone guardado (só dígitos) -> texto legível. Número brasileiro, com ou sem o 55 (10 a 13 dígitos), vira "(11) 99999-8888"; outro formato volta como veio.
 * Exemplo: `formatarTelefone('5511999998888')` e `formatarTelefone('11999998888')` são "(11) 99999-8888".
 */
export function formatarTelefone(digitos: string): string {
  const brasileiro = /^(?:55)?(\d{2})(\d{4,5})(\d{4})$/.exec(digitos)
  return brasileiro ? `(${brasileiro[1]}) ${brasileiro[2]}-${brasileiro[3]}` : digitos
}

/**
 * Máscara enquanto se digita: só dígitos (sem o 55 de quem colou o número com país), até DDD + 9 dígitos.
 * Exemplo: `mascararTelefone('16999999999')` é "(16) 99999-9999"; `mascararTelefone('1699')` é "(16) 99".
 */
export function mascararTelefone(digitado: string): string {
  let digitos = digitado.replace(/\D/g, '')
  if (digitos.length > 11 && digitos.startsWith('55')) digitos = digitos.slice(2)
  digitos = digitos.slice(0, 11)
  if (digitos.length <= 2) return digitos === '' ? '' : `(${digitos}`
  const corte = digitos.length > 10 ? 7 : 6
  const numero = digitos.length > 6 ? `${digitos.slice(2, corte)}-${digitos.slice(corte)}` : digitos.slice(2)
  return `(${digitos.slice(0, 2)}) ${numero}`
}
