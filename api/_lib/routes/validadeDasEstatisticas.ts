/**
 * Quanto as estatísticas ficam na memória. Contar meses de atendimento é a leitura mais pesada do painel e só muda quando a equipe
 * conclui ou edita algo: toda gravação do painel limpa o cache da barbearia, então o prazo só cobre o que mudar fora do BFF.
 */
export const VALIDADE_DAS_ESTATISTICAS_MS = 60_000
