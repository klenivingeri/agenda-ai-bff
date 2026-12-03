import { LIMITES_AGENDAMENTO } from '../../../shared/contracts.ts'
import type { ClientePedidoDto } from '../../../shared/clientes.ts'
import { campoInvalido, lerObjeto, lerTexto, lerTextoNoFormato } from './leituraDeCampos.ts'
import { normalizarEmail } from './provisionamento.ts'

const { nomeCliente, telefoneMinimoDigitos: minimo, telefoneMaximoDigitos: maximo } = LIMITES_AGENDAMENTO

const FORMATO_DO_TELEFONE = new RegExp(`^\\d{${minimo},${maximo}}$`)

/** E-mail opcional: ausente ou vazio vira ""; preenchido precisa ter o formato nome@dominio.com (volta em minúsculas). */
function lerEmailOpcional(valor: unknown): string {
  if (valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '')) return ''
  try {
    return normalizarEmail(typeof valor === 'string' ? valor : '')
  } catch {
    throw campoInvalido('email', valor, 'e-mail no formato nome@dominio.com, ou vazio')
  }
}

/** Corpo do POST /painel/clientes e do PUT /painel/clientes/:clienteId: nome, telefone (só dígitos, com código do país, como no agendamento) e e-mail opcional. */
export function lerClientePedido(corpo: unknown): ClientePedidoDto {
  const objeto = lerObjeto(corpo, 'corpo')
  return {
    nome: lerTexto(objeto.nome, 'nome', nomeCliente),
    telefone: lerTextoNoFormato(objeto.telefone, 'telefone', FORMATO_DO_TELEFONE, `só dígitos com código do país (${minimo} a ${maximo} dígitos, ex.: 5511999998888)`),
    email: lerEmailOpcional(objeto.email),
  }
}
