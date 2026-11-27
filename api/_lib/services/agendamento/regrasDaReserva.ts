import type { ModoConfirmacao, StatusAgendamento } from '../../../../shared/contracts.ts'
import type { Ocupacao } from '../../repositories/contratos.ts'

/**
 * Status de um agendamento recém-criado (docs/explore.md, seção 3):
 * `MANUAL` espera o "Aceitar"; `AUTO` confirma na hora, **exceto** para quem ainda não teve o contato
 * confirmado, que fica em `AWAITING_CONTACT` até alguém confirmar (2.5 e 2.6).
 */
export function statusInicial(modo: ModoConfirmacao, contatoConfirmado: boolean): StatusAgendamento {
  if (modo === 'MANUAL') return 'PENDING_APPROVAL'
  return contatoConfirmado ? 'CONFIRMED' : 'AWAITING_CONTACT'
}

/**
 * Entre os barbeiros livres naquele horário, o que tem menos atendimentos no dia (empate: o primeiro da lista).
 * Dá ao "Qualquer barbeiro" uma distribuição justa em vez de sempre cair no mesmo. `ocupacoes` é a janela do dia.
 */
export function escolherBarbeiro(livres: readonly string[], ocupacoes: readonly Ocupacao[]): string | null {
  const carga = (barbeiroId: string): number => ocupacoes.filter((ocupacao) => ocupacao.barbeiroId === barbeiroId).length
  return livres.reduce<string | null>((melhor, atual) => (melhor === null || carga(atual) < carga(melhor) ? atual : melhor), null)
}
