const MOEDA = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** `formatarPreco(40)` é "R$ 40,00". */
export function formatarPreco(valor: number): string {
  return MOEDA.format(valor)
}

/** `formatarDuracao(90)` é "1 h 30 min"; `formatarDuracao(45)`, "45 min". */
export function formatarDuracao(minutos: number): string {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) return `${resto} min`
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`
}

/** Número como o usuário digita no Brasil: aceita vírgula decimal ("40,5") e sinal ("-10"). */
export function lerNumeroDigitado(texto: string, rotulo: string): number {
  const numero = Number(texto.trim().replace(',', '.'))
  if (texto.trim() !== '' && Number.isFinite(numero)) return numero
  throw new Error(`${rotulo}: informe um número (recebido: ${JSON.stringify(texto)}). Exemplo: 40,50.`)
}

/** Inverso de `lerNumeroDigitado`, para preencher o campo: `numeroParaCampo(40.5)` é "40,5". */
export function numeroParaCampo(numero: number): string {
  return String(numero).replace('.', ',')
}
