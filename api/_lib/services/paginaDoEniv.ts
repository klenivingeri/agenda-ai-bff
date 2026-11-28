import type { ClienteDaVitrineDto, PaginaDoEnivDto } from '../../../shared/contracts.ts'
import type { BarbeariaDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'

const SUFIXO_DO_ENIV = '.eniv.com.br'

/** O endereço que o cliente usa: o subdomínio do Eniv, quando há; senão o primeiro cadastrado. `null` sem nenhum endereço (não há como mostrar o logo). */
function enderecoDaBarbearia(barbearia: BarbeariaDoc): string | null {
  const dominios = barbearia.dominios ?? []
  return dominios.find((dominio) => dominio.endsWith(SUFIXO_DO_ENIV)) ?? dominios[0] ?? null
}

function clienteDaVitrine(barbearia: BarbeariaDoc): ClienteDaVitrineDto[] {
  const endereco = enderecoDaBarbearia(barbearia)
  if (!endereco) return []
  return [{ nome: barbearia.nome, endereco: `https://${endereco}`, logo: `https://${endereco}/api/site/marca/icon-192.png` }]
}

/** Só o que pode ser público: nome, endereço e logo das barbearias que o dono pôs na vitrine, e o WhatsApp do Eniv. */
export async function montarPaginaDoEniv(repositorios: Repositorios): Promise<PaginaDoEnivDto> {
  const [barbearias, whatsapp] = await Promise.all([repositorios.barbearias.listarDaVitrine(), repositorios.sistema.lerWhatsappDoEniv()])
  return { whatsapp, clientes: barbearias.flatMap(clienteDaVitrine) }
}
