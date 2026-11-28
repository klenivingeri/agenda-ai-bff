const MENSAGEM_DO_ORCAMENTO = 'Olá! Quero um orçamento do Eniv para o meu negócio.'

/**
 * Link do WhatsApp para pedir orçamento. `whatsapp` vem do painel do dono (só dígitos, com o 55); enquanto estiver vazio o link abre o
 * WhatsApp com a mensagem pronta e deixa a pessoa escolher o contato, em vez de quebrar.
 */
export function linkDoOrcamento(whatsapp: string): string {
  const destino = /^\d{12,13}$/.test(whatsapp) ? whatsapp : ''
  return `https://wa.me/${destino}?text=${encodeURIComponent(MENSAGEM_DO_ORCAMENTO)}`
}
