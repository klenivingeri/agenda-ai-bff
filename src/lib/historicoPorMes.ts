export interface MesDoHistorico<Item> {
  /** "AAAA-MM", no fuso da barbearia. */
  chave: string
  /** "novembro de 2026". */
  rotulo: string
  itens: Item[]
}

function mesDoInstante(iso: string, fuso: string): { chave: string; rotulo: string } {
  const instante = new Date(iso)
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit' }).formatToParts(instante)
  const valor = (tipo: string): string => partes.find((parte) => parte.type === tipo)?.value ?? ''
  return { chave: `${valor('year')}-${valor('month')}`, rotulo: new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, month: 'long', year: 'numeric' }).format(instante) }
}

/**
 * Agrupa por mês (no fuso da barbearia), mantendo a ordem de entrada: com a lista do mais recente para o mais antigo,
 * os meses saem do mais recente para o mais antigo e os itens de cada mês também.
 * Exemplo: `agruparPorMesDoInstante([{ inicio: '2026-11-23T13:00:00.000Z' }], 'America/Sao_Paulo')[0].rotulo` é "novembro de 2026".
 */
export function agruparPorMesDoInstante<Item extends { inicio: string }>(itens: readonly Item[], fuso: string): MesDoHistorico<Item>[] {
  const meses: MesDoHistorico<Item>[] = []
  for (const item of itens) {
    const { chave, rotulo } = mesDoInstante(item.inicio, fuso)
    const existente = meses.find((mes) => mes.chave === chave)
    if (existente) existente.itens.push(item)
    else meses.push({ chave, rotulo, itens: [item] })
  }
  return meses
}
