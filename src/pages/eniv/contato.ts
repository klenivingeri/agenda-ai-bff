import { linkDoWhatsapp } from '@/lib/whatsapp.ts'

const MENSAGEM_DO_ORCAMENTO = 'Olá! Quero um orçamento do Eniv para o meu negócio.'

/** Dias de teste que o Eniv oferece a quem pede por contato. */
export const DIAS_DE_TESTE = 45

const MENSAGEM_DO_TESTE = `Olá! Quero solicitar os ${DIAS_DE_TESTE} dias de teste do Eniv para o meu negócio.`

/** Sem número válido o link ainda abre o WhatsApp com a mensagem pronta. */
function linkComMensagem(whatsapp: string, mensagem: string): string {
  return linkDoWhatsapp(whatsapp, mensagem) ?? `https://wa.me/?text=${encodeURIComponent(mensagem)}`
}

/**
 * Link do WhatsApp para pedir orçamento. `whatsapp` vem do painel do dono (só dígitos, com o 55); enquanto estiver vazio o link abre o
 * WhatsApp com a mensagem pronta e deixa a pessoa escolher o contato, em vez de quebrar.
 */
export const linkDoOrcamento = (whatsapp: string): string => linkComMensagem(whatsapp, MENSAGEM_DO_ORCAMENTO)

/** Mesmo contato, com a mensagem de quem quer os dias de teste. */
export const linkDoTeste = (whatsapp: string): string => linkComMensagem(whatsapp, MENSAGEM_DO_TESTE)
