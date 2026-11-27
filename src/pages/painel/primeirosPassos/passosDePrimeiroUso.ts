import type { CatalogoAdminDto, ConfiguracaoAdminDto, MembroAdminDto } from '../../../../shared/contracts.ts'

/** Tudo que o checklist lê para saber o que já está pronto. */
export interface DadosDoChecklist {
  catalogo: CatalogoAdminDto
  equipe: readonly MembroAdminDto[]
  configuracao: ConfiguracaoAdminDto
}

export interface PassoDePrimeiroUso {
  id: 'servicos' | 'barbeiros' | 'horarios' | 'whatsapp'
  rotulo: string
  feito: boolean
  /** Rota do painel onde o passo se resolve. */
  rota: string
}

/** Serviço só conta se aparece no site: ele e a categoria dele precisam estar ativos. */
function temServicoNoSite({ categorias, servicos }: CatalogoAdminDto): boolean {
  const ativas = new Set(categorias.filter((categoria) => categoria.ativa).map((categoria) => categoria.id))
  return servicos.some((servico) => servico.ativo && ativas.has(servico.categoriaId))
}

const barbeirosAtivos = (equipe: readonly MembroAdminDto[]): MembroAdminDto[] => equipe.filter((membro) => membro.ativo && membro.atende)

const temExpediente = (membro: MembroAdminDto): boolean => membro.horarios.some((horario) => horario.expediente !== null)

/** Os passos para a barbearia começar a receber agendamento (docs/explore.md, 8.6). */
export function passosDePrimeiroUso({ catalogo, equipe, configuracao }: DadosDoChecklist): PassoDePrimeiroUso[] {
  const barbeiros = barbeirosAtivos(equipe)
  return [
    { id: 'servicos', rotulo: 'Cadastrar um serviço', feito: temServicoNoSite(catalogo), rota: '/painel/servicos' },
    { id: 'barbeiros', rotulo: 'Ter um barbeiro que atende (pode ser você)', feito: barbeiros.length > 0, rota: '/painel/equipe' },
    { id: 'horarios', rotulo: 'Definir o horário semanal de um barbeiro', feito: barbeiros.some(temExpediente), rota: '/painel/equipe' },
    { id: 'whatsapp', rotulo: 'Informar o WhatsApp da barbearia', feito: configuracao.whatsappBarbearia !== '', rota: '/painel/configuracao' },
  ]
}
