import { createHash } from 'node:crypto'
import type { IntegracoesDto, SitePublicoDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { BarbeariaDoc, CategoriaDoc, ConfiguracaoDoc, MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { paraAvisoDto, paraBarbeiroPublicoDto, paraCategoriasDto, paraConfiguracaoPublicaDto } from './mapeadores.ts'

type SiteSemVersao = Omit<SitePublicoDto, 'versao'>

interface CatalogoLido {
  categorias: CategoriaDoc[]
  servicos: ServicoDoc[]
  barbeiros: MembroEquipeDoc[]
}

/** A versão é um hash do conteúdo: só muda quando algo que o cliente vê muda, e o navegador só troca a cópia nesse caso. */
export function calcularVersao(conteudo: SiteSemVersao): string {
  return createHash('sha1').update(JSON.stringify(conteudo)).digest('hex').slice(0, 12)
}

/** O valor da barbearia vale; sem ele, o do ambiente (projetos que ainda configuram por variável). Vazio = indisponível. */
function montarIntegracoes(barbearia: BarbeariaDoc, padroes: Partial<IntegracoesDto>): IntegracoesDto {
  return {
    googleClientId: barbearia.googleClientId || padroes.googleClientId || '',
    vapidPublicKey: barbearia.vapidPublicKey || padroes.vapidPublicKey || '',
  }
}

function montarConteudo(barbearia: BarbeariaDoc, configuracao: ConfiguracaoDoc, catalogo: CatalogoLido, padroes: Partial<IntegracoesDto>): SiteSemVersao {
  return {
    nome: barbearia.nome,
    aparencia: configuracao.aparencia,
    aviso: paraAvisoDto(configuracao.aviso),
    configuracao: paraConfiguracaoPublicaDto(configuracao),
    categorias: paraCategoriasDto(catalogo.categorias, catalogo.servicos),
    barbeiros: catalogo.barbeiros.map(paraBarbeiroPublicoDto),
    integracoes: montarIntegracoes(barbearia, padroes),
  }
}

/** Reúne aparência, aviso, horários e catálogo ativos para a Home abrir com um pedido só. */
export async function montarSitePublico(tenant: string, repositorios: Repositorios, padroes: Partial<IntegracoesDto> = {}): Promise<SitePublicoDto> {
  const [barbearia, configuracao, categorias, servicos, barbeiros] = await Promise.all([
    repositorios.barbearias.buscarAtiva(tenant),
    repositorios.configuracoes.buscar(tenant),
    repositorios.catalogo.listarCategoriasAtivas(tenant),
    repositorios.catalogo.listarServicosAtivos(tenant),
    repositorios.equipe.listarBarbeirosAtivos(tenant),
  ])
  if (!barbearia || !configuracao) {
    throw new ErroHttp(404, 'TENANT_SEM_CONFIGURACAO', `Barbearia ${JSON.stringify(tenant)} sem registro ou configuração. Rode o script tenant:criar.`)
  }
  const conteudo = montarConteudo(barbearia, configuracao, { categorias, servicos, barbeiros }, padroes)
  return { versao: calcularVersao(conteudo), ...conteudo }
}
