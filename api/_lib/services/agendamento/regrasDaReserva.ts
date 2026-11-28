import type { ModoConfirmacao, StatusAgendamento } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { Ocupacao } from '../../repositories/contratos.ts'

/** Situação do login de quem agenda: se a barbearia tem login Google configurado e se a requisição traz uma conta válida. */
export interface LoginDoCliente {
  disponivel: boolean
  contaLogada: boolean
}

/**
 * O admin pode exigir login para agendar (`exigeLoginParaAgendar`). A exigência só vale com o login disponível: sem
 * `googleClientId` ninguém conseguiria entrar, e a barbearia ficaria sem agendar por um erro de configuração.
 */
export function exigirLoginParaAgendar(exigeLogin: boolean, login: LoginDoCliente): void {
  if (!exigeLogin || !login.disponivel || login.contaLogada) return
  throw new ErroHttp(401, 'LOGIN_OBRIGATORIO', 'Esta barbearia só aceita agendamento de quem entrou com a conta Google (recebido: agendamento sem login). Entre com o Google e tente de novo.')
}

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
