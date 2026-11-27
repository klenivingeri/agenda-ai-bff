/** Erro com status HTTP. A mensagem é mostrada ao cliente, então nunca inclui detalhes internos. */
export class ErroHttp extends Error {
  readonly status: number
  readonly codigo: string

  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem)
    this.name = 'ErroHttp'
    this.status = status
    this.codigo = codigo
  }
}
