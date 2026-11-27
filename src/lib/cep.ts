/** Partes do endereço que o CEP traz; `numero` o admin digita. */
export interface PartesDoEndereco {
  logradouro?: string
  numero?: string
  bairro?: string
  localidade?: string
  uf?: string
}

/** Resposta do ViaCEP (serviço público e gratuito, sem chave). Com CEP inexistente vem `{ erro: true }`. */
type RespostaViaCep = PartesDoEndereco & { erro?: boolean | string }

/** Só os 8 dígitos do CEP: aceita "01310-100" e "01310100". */
export function soDigitosDoCep(texto: string): string {
  return texto.replace(/\D/g, '').slice(0, 8)
}

/** "01310100" vira "01310-100"; incompleto fica como está. */
export function formatarCep(texto: string): string {
  const digitos = soDigitosDoCep(texto)
  return digitos.length > 5 ? `${digitos.slice(0, 5)}-${digitos.slice(5)}` : digitos
}

/** "Rua X, 123, Bairro, Cidade - UF"; partes vazias (ex.: sem número) ficam de fora. */
export function montarEndereco({ logradouro, numero, bairro, localidade, uf }: PartesDoEndereco): string {
  const cidade = [localidade, uf].filter(Boolean).join(' - ')
  return [logradouro, numero?.trim(), bairro, cidade].filter(Boolean).join(', ')
}

/** Busca as partes do endereço do CEP. Devolve `null` se o CEP não existe; lança `Error` se o serviço falhar. */
export async function buscarEnderecoPorCep(cep: string): Promise<PartesDoEndereco | null> {
  const digitos = soDigitosDoCep(cep)
  if (digitos.length !== 8) throw new Error(`CEP: informe os 8 dígitos (recebido: ${JSON.stringify(cep)}).`)
  const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`)
  if (!resposta.ok) throw new Error(`Não foi possível consultar o CEP agora (status ${resposta.status}). Digite o endereço manualmente.`)
  const dados = (await resposta.json()) as RespostaViaCep
  if (dados.erro || !montarEndereco(dados)) return null
  const { logradouro, bairro, localidade, uf } = dados
  return { logradouro, bairro, localidade, uf }
}
