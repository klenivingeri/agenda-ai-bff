/** Conta Google: o e-mail é o `clienteId`, e um e-mail nunca colide com o UUID do navegador (ver `identidade.ts`). */
export const ehContaGoogle = (clienteId: string): boolean => clienteId.includes('@')

/** Cliente verificado (o selo): só quem tem e-mail no banco, isto é, conta Google (docs/explore.md, 2.6). */
export function clienteVerificado(cliente: { clienteId: string } | null | undefined): boolean {
  return cliente ? ehContaGoogle(cliente.clienteId) : false
}
