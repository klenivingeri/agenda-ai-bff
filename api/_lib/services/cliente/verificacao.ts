/** Cliente verificado (o selo): só quem tem conta Google (`googleSub`), nunca o cadastro só do navegador (docs/explore.md, 2.6). */
export function clienteVerificado(cliente: { googleSub?: string } | null | undefined): boolean {
  return Boolean(cliente?.googleSub)
}
