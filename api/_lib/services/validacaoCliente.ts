import { LIMITES_AGENDAMENTO } from '../../../shared/contracts.ts'
import type { ClientePedidoDto } from '../../../shared/clientes.ts'
import { lerObjeto, lerTexto, lerTextoNoFormato } from './leituraDeCampos.ts'

const { nomeCliente, telefoneMinimoDigitos: minimo, telefoneMaximoDigitos: maximo } = LIMITES_AGENDAMENTO

const FORMATO_DO_TELEFONE = new RegExp(`^\\d{${minimo},${maximo}}$`)

/** Corpo do PUT /painel/clientes/:clienteId: nome e telefone (só dígitos, com código do país, como no agendamento). */
export function lerClientePedido(corpo: unknown): ClientePedidoDto {
  const objeto = lerObjeto(corpo, 'corpo')
  return {
    nome: lerTexto(objeto.nome, 'nome', nomeCliente),
    telefone: lerTextoNoFormato(objeto.telefone, 'telefone', FORMATO_DO_TELEFONE, `só dígitos com código do país (${minimo} a ${maximo} dígitos, ex.: 5511999998888)`),
  }
}
