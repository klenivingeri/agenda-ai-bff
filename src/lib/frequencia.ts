import { primeiroDiaDoMes } from '../../shared/calendario.ts'
import { MESES_DA_FREQUENCIA } from '../../shared/clientes.ts'
import { agruparPorMesDoInstante, type MesDoHistorico } from './historicoPorMes.ts'

const NOME_DO_MES = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' })

/** Mês de hoje menos `atras` meses: chave "AAAA-MM" e o nome ("novembro de 2026"). `hoje` é "AAAA-MM-DD" no fuso da barbearia. */
function mesAtras(hoje: string, atras: number): { chave: string; rotulo: string } {
  const primeiro = primeiroDiaDoMes(hoje, -atras)
  return { chave: primeiro.slice(0, 7), rotulo: NOME_DO_MES.format(new Date(`${primeiro}T00:00:00Z`)) }
}

/**
 * Os meses do período, do mais recente para o mais antigo: os 6 que terminam no mês de hoje, mais qualquer mês futuro
 * que tenha item. Cada mês traz os itens dele na ordem recebida; mês sem item fica com a lista vazia (as pausas aparecem).
 * Exemplo: `mesesDoPeriodo('2026-11-22', [{ inicio: '2026-11-05T13:00:00Z' }], 'America/Sao_Paulo')[0].itens.length` é 1.
 */
export function mesesDoPeriodo<Item extends { inicio: string }>(hoje: string, itens: readonly Item[], fuso: string, meses: number = MESES_DA_FREQUENCIA): MesDoHistorico<Item>[] {
  const comItens = agruparPorMesDoInstante(itens, fuso)
  const janela = Array.from({ length: meses }, (_, atras) => mesAtras(hoje, atras))
  const doPeriodo = janela.map((mes) => ({ ...mes, itens: comItens.find((m) => m.chave === mes.chave)?.itens ?? [] }))
  const futuros = comItens.filter((mes) => !janela.some((j) => j.chave === mes.chave))
  return [...futuros, ...doPeriodo].sort((a, b) => b.chave.localeCompare(a.chave))
}
