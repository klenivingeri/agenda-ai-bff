/**
 * Aceite dos Termos de uso do Eniv pelo admin do negócio, no primeiro login do painel.
 * Quem liga ou desliga é a variável `EXIGIR_ACEITE_DOS_TERMOS` do servidor (padrão: desligado). O BFF decide
 * (campo `aceitePendente` da sessão) e o front só obedece.
 */

/** Suba quando os Termos mudarem de forma relevante: todo admin precisa aceitar de novo (com a exigência ligada). */
export const VERSAO_DOS_TERMOS = '2026-12-03'

/** Os Termos do Eniv ficam no endereço da empresa; o painel roda no domínio de cada negócio, por isso o link é absoluto. */
export const ENDERECO_DOS_TERMOS_DO_ENIV = 'https://eniv.com.br/termos'

/** Só o admin fecha o contrato pelo negócio. Quem já aceitou a versão atual não é perguntado de novo; com `exigir` desligado ninguém é. */
export function aceiteDosTermosPendente(exigir: boolean, papel: string, versaoAceita: string | undefined): boolean {
  return exigir && papel === 'ADMIN' && versaoAceita !== VERSAO_DOS_TERMOS
}
