/**
 * Link `wa.me` para abrir conversa. `numero` vem como a configuração guarda: só dígitos com código do país
 * (ex.: 5511999998888). Vazio dá `null`, para a tela esconder o botão em vez de abrir um link quebrado.
 * Exemplo: `linkDoWhatsapp('5511999998888', 'Oi!')` é "https://wa.me/5511999998888?text=Oi!".
 */
export function linkDoWhatsapp(numero: string, texto?: string): string | null {
  if (!/^\d{10,15}$/.test(numero)) return null
  const base = `https://wa.me/${numero}`
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base
}
