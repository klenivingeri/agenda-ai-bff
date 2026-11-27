/** Mapa do Google embutido por endereço: não exige chave de API. */
export function urlDoMapaIncorporado(endereco: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(endereco)}&output=embed`
}

/** Link que abre o endereço no Google Maps (ou no app de mapas do celular). */
export function linkDoMapa(endereco: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`
}
