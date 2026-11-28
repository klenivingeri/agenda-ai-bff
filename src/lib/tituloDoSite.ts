import { ehCaminhoDoPainel } from '../../shared/caminhoDoPainel.ts'

/**
 * Título da aba e nome do ícone no iOS: o nome da barbearia no site e "<nome> Painel" no painel, para quem instala os dois
 * (cada um é um app) distinguir os ícones na tela inicial.
 */
export const tituloDoSite = (nome: string, caminho: string): string => (ehCaminhoDoPainel(caminho) ? `${nome} Painel` : nome)
