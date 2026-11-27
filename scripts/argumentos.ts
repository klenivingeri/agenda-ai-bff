import { parseArgs } from 'node:util'

/** Lê `--nome valor` das opções declaradas e exige as obrigatórias, com mensagem que diz o formato esperado. */
export function lerOpcoes<const Nomes extends string>(nomes: readonly Nomes[], obrigatorias: readonly Nomes[], argv = process.argv.slice(2)): Record<Nomes, string | undefined> {
  const opcoes = Object.fromEntries(nomes.map((nome) => [nome, { type: 'string' as const }]))
  const { values } = parseArgs({ args: argv, options: opcoes })
  const faltando = obrigatorias.filter((nome) => !values[nome])
  if (faltando.length > 0) {
    throw new Error(`Faltam as opções ${faltando.map((n) => `--${n}`).join(', ')} (recebido: ${JSON.stringify(argv)}). Formato: --opcao valor.`)
  }
  return values as Record<Nomes, string | undefined>
}
