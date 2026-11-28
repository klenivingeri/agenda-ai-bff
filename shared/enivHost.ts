/** Endereços da página de apresentação do Eniv (a empresa, não uma barbearia). Os demais endereços são de barbearias. */
export const HOSTS_DA_PAGINA_DO_ENIV: readonly string[] = ['eniv.com.br', 'www.eniv.com.br']

/** `host` já em minúsculas e sem porta. */
export const ehHostDaPaginaDoEniv = (host: string): boolean => HOSTS_DA_PAGINA_DO_ENIV.includes(host)
