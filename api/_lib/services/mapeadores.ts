import type {
  AcaoDoAgendamento,
  AgendamentoDto,
  AgendamentoPainelDto,
  AvisoDto,
  BarbeiroPublicoDto,
  BlocoDoAgendamentoDto,
  CategoriaAdminDto,
  CategoriaDto,
  ConfiguracaoAdminDto,
  ConfiguracaoPublicaDto,
  MembroAdminDto,
  ServicoAdminDto,
  ServicoDto,
  UsuarioSessaoDto,
} from '../../../shared/contracts.ts'
import { COR_PADRAO_DO_PAINEL, ehMarcaValida } from '../../../shared/marcas.ts'
import type { AgendamentoDoc, AvisoDoc, BlocoAgendamentoDoc, CategoriaDoc, ConfiguracaoDoc, MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'

/** Registro do banco -> DTO da tela: `_id` vira `id`, datas viram ISO, campos internos não saem. */

export function paraAvisoDto(aviso: AvisoDoc): AvisoDto {
  return { ...aviso, inicio: aviso.inicio?.toISOString() ?? null, fim: aviso.fim?.toISOString() ?? null }
}

export function paraServicoDto(servico: ServicoDoc): ServicoDto {
  return {
    id: servico._id.toHexString(),
    categoriaId: servico.categoriaId.toHexString(),
    subcategoria: servico.subcategoria,
    nome: servico.nome,
    descricao: servico.descricao,
    preco: servico.preco,
    duracaoBaseMin: servico.duracaoBaseMin,
    ordem: servico.ordem,
    perguntas: servico.perguntas,
  }
}

/** Monta as categorias com seus serviços ativos. Categoria sem serviço ativo não aparece (docs/explore.md, 8.6). */
export function paraCategoriasDto(categorias: CategoriaDoc[], servicos: ServicoDoc[]): CategoriaDto[] {
  return categorias
    .map((categoria) => ({
      id: categoria._id.toHexString(),
      nome: categoria.nome,
      ordem: categoria.ordem,
      subcategorias: categoria.subcategorias,
      servicos: servicos.filter((servico) => servico.categoriaId.equals(categoria._id)).map(paraServicoDto),
    }))
    .filter((categoria) => categoria.servicos.length > 0)
}

export function paraBarbeiroPublicoDto(membro: MembroEquipeDoc): BarbeiroPublicoDto {
  return { id: membro._id.toHexString(), nome: membro.nome, horarios: membro.horarios }
}

export function paraConfiguracaoPublicaDto(configuracao: ConfiguracaoDoc): ConfiguracaoPublicaDto {
  return {
    estiloHorarios: configuracao.estiloHorarios,
    grade: configuracao.grade,
    clienteEscolheBarbeiro: configuracao.clienteEscolheBarbeiro,
    exigeLoginParaAgendar: configuracao.exigeLoginParaAgendar,
    whatsappBarbearia: configuracao.whatsappBarbearia,
    enderecoBarbearia: configuracao.enderecoBarbearia,
    fusoHorario: configuracao.fusoHorario,
    funcionamento: configuracao.funcionamento,
  }
}

export function paraUsuarioSessaoDto(membro: MembroEquipeDoc): UsuarioSessaoDto {
  return { id: membro._id.toHexString(), nome: membro.nome, email: membro.email, papel: membro.papel, permissoes: { ...membro.permissoes }, corDoPainel: ehMarcaValida(membro.corDoPainel) ? membro.corDoPainel : COR_PADRAO_DO_PAINEL }
}

export function paraCategoriaAdminDto(categoria: CategoriaDoc): CategoriaAdminDto {
  return { id: categoria._id.toHexString(), nome: categoria.nome, ordem: categoria.ordem, subcategorias: categoria.subcategorias, ativa: categoria.ativa }
}

export function paraServicoAdminDto(servico: ServicoDoc): ServicoAdminDto {
  return { ...paraServicoDto(servico), ativo: servico.ativo }
}

/** Estilo, grade, intervalo, modo e quem pode marcar o quê: o que define os horários que o cliente vê. */
function paraAgendaAdminDto(configuracao: ConfiguracaoDoc) {
  return {
    estiloHorarios: configuracao.estiloHorarios,
    grade: configuracao.grade,
    intervaloAtendimentoMin: configuracao.intervaloAtendimentoMin,
    modoAgenda: configuracao.modoAgenda,
    janelaSequencia: configuracao.janelaSequencia,
    clienteEscolheBarbeiro: configuracao.clienteEscolheBarbeiro,
    exigeLoginParaAgendar: configuracao.exigeLoginParaAgendar,
    diasParaAgendar: configuracao.diasParaAgendar,
  }
}

/** Tudo que o admin edita; `_id` e `tenant` ficam de fora. Campo a campo para um campo interno novo não vazar. */
export function paraConfiguracaoAdminDto(configuracao: ConfiguracaoDoc): ConfiguracaoAdminDto {
  return {
    aparencia: configuracao.aparencia,
    aviso: paraAvisoDto(configuracao.aviso),
    ...paraAgendaAdminDto(configuracao),
    modoConfirmacao: configuracao.modoConfirmacao,
    limiteAgendamentosAtivos: configuracao.limiteAgendamentosAtivos,
    whatsappBarbearia: configuracao.whatsappBarbearia,
    enderecoBarbearia: configuracao.enderecoBarbearia,
    prazoLiberacaoMin: configuracao.prazoLiberacaoMin,
    notificacoes: configuracao.notificacoes,
    funcionamento: configuracao.funcionamento,
    fusoHorario: configuracao.fusoHorario,
  }
}

/** Nome de cada barbeiro por id, para o agendamento mostrar quem atende sem guardar o nome no documento. */
export function nomesDaEquipe(membros: readonly MembroEquipeDoc[]): ReadonlyMap<string, string> {
  return new Map(membros.map((membro) => [membro._id.toHexString(), membro.nome]))
}

function paraBlocoDto(bloco: BlocoAgendamentoDoc, nomes: ReadonlyMap<string, string>): BlocoDoAgendamentoDto {
  const barbeiroId = bloco.barbeiroId?.toHexString() ?? null
  return {
    pessoa: bloco.pessoa,
    barbeiroId,
    barbeiroNome: barbeiroId === null ? null : (nomes.get(barbeiroId) ?? null),
    inicio: bloco.inicio.toISOString(),
    fim: bloco.fim.toISOString(),
    servicos: bloco.servicos.map(({ nome, preco, duracaoMin, respostas }) => ({ nome, preco, duracaoMin, respostas })),
  }
}

/** Agendamento como o cliente vê: sem `_id`, `tenant` nem `clienteId` (o segredo do navegador não volta). Início e fim vêm dos blocos. */
export function paraAgendamentoDto(agendamento: AgendamentoDoc, contatoConfirmado: boolean, nomes: ReadonlyMap<string, string>): AgendamentoDto {
  const primeiro = agendamento.blocos[0]
  const ultimo = agendamento.blocos[agendamento.blocos.length - 1]
  return {
    codigo: agendamento.codigo,
    status: agendamento.status,
    inicio: (primeiro?.inicio ?? agendamento.criadoEm).toISOString(),
    fim: (ultimo?.fim ?? agendamento.criadoEm).toISOString(),
    duracaoMin: agendamento.duracaoMin,
    preco: agendamento.preco,
    contatoConfirmado,
    blocos: agendamento.blocos.map((bloco) => paraBlocoDto(bloco, nomes)),
    criadoEm: agendamento.criadoEm.toISOString(),
  }
}

/** Agendamento para a equipe: o do cliente mais quem é e o telefone (já decifrado), e as ações permitidas a quem está vendo. */
export function paraAgendamentoPainelDto(
  agendamento: AgendamentoDoc,
  cliente: { nome: string; telefone: string; contatoConfirmado: boolean },
  nomes: ReadonlyMap<string, string>,
  acoes: AcaoDoAgendamento[],
): AgendamentoPainelDto {
  return { ...paraAgendamentoDto(agendamento, cliente.contatoConfirmado, nomes), cliente: { nome: cliente.nome, telefone: cliente.telefone }, acoes }
}

export function paraMembroAdminDto(membro: MembroEquipeDoc): MembroAdminDto {
  return {
    id: membro._id.toHexString(),
    nome: membro.nome,
    email: membro.email,
    papel: membro.papel,
    ativo: membro.ativo,
    atende: membro.atende,
    horarios: membro.horarios,
    folgas: membro.folgas,
    permissoes: { ...membro.permissoes },
  }
}
