/**
 * Contratos compartilhados entre o front (src/) e o BFF (api/). Só tipos e constantes: nada de I/O.
 * O BFF devolve estes DTOs, nunca o registro cru do banco (`_id` vira `id`, datas viram ISO).
 */

export const PAPEIS = ['ADMIN', 'MANAGER', 'BARBER'] as const
export type Papel = (typeof PAPEIS)[number]


export const GRADES_MINUTOS = [15, 30, 60] as const
export type GradeMinutos = (typeof GRADES_MINUTOS)[number]

export const MODOS_AGENDA = ['FREE', 'SEQUENTIAL'] as const
export type ModoAgenda = (typeof MODOS_AGENDA)[number]

export const MODOS_CONFIRMACAO = ['AUTO', 'MANUAL'] as const
export type ModoConfirmacao = (typeof MODOS_CONFIRMACAO)[number]

export const TIPOS_AVISO = ['INFO', 'ALERTA'] as const
export type TipoAviso = (typeof TIPOS_AVISO)[number]

/** Corpo padronizado de erro da API. A mensagem diz o valor recebido e o formato esperado. */
export interface ErroApiDto {
  erro: { codigo: string; mensagem: string }
}

/** Horário "HH:mm" no fuso da barbearia. */
export interface IntervaloDoDiaDto {
  inicio: string
  fim: string
}

/** Um dia da semana de um barbeiro. `diaSemana`: 0 = domingo ... 6 = sábado. `expediente` nulo = folga fixa. */
export interface HorarioSemanalDto {
  diaSemana: number
  expediente: IntervaloDoDiaDto | null
  almoco: IntervaloDoDiaDto | null
}

/** Funcionamento da barbearia num dia. `expediente` nulo = fechada. Os barbeiros trabalham dentro dele. */
export interface FuncionamentoDiaDto {
  diaSemana: number
  expediente: IntervaloDoDiaDto | null
}

export interface AparenciaDto {
  subtitulo: string
  /** Cor principal da marca em #rrggbb; o front deriva os cinco tons dela. */
  corPrincipal: string
}

/** Aviso ao entrar no site (docs/explore.md, 8.7). `inicio` e `fim` em ISO, ou nulos. */
export interface AvisoDto {
  ativo: boolean
  mensagem: string
  tipo: TipoAviso
  inicio: string | null
  fim: string | null
}

export interface OpcaoPerguntaDto {
  rotulo: string
  ajusteDuracaoMin: number
  ajustePreco: number
}

export interface PerguntaServicoDto {
  id: string
  enunciado: string
  opcoes: OpcaoPerguntaDto[]
}

export interface ServicoDto {
  id: string
  categoriaId: string
  subcategoria: string | null
  nome: string
  descricao: string
  preco: number
  duracaoBaseMin: number
  ordem: number
  perguntas: PerguntaServicoDto[]
}

export interface CategoriaDto {
  id: string
  nome: string
  ordem: number
  subcategorias: string[]
  servicos: ServicoDto[]
}

/** Barbeiro como o cliente enxerga: sem e-mail, papel ou permissões. */
export interface BarbeiroPublicoDto {
  id: string
  nome: string
  horarios: HorarioSemanalDto[]
}

/** Parte da configuração que o cliente precisa; o resto fica só no painel. */
export interface ConfiguracaoPublicaDto {
  grade: GradeMinutos
  /** Com `true` o atendimento ocupa só o horário da grade; então o pedido não aceita mais de uma pessoa (atendimento seguido invadiria a grade). */
  ultrapassaGrade: boolean
  clienteEscolheBarbeiro: boolean
  /** O admin decide: `true` = só agenda quem entrou com o Google. Só vale com o login disponível (`integracoes.googleClientId`). */
  exigeLoginParaAgendar: boolean
  whatsappBarbearia: string
  /** Endereço em texto livre; vazio enquanto não configurado (o mapa não aparece). */
  enderecoBarbearia: string
  fusoHorario: string
  /** Os 7 dias; a Home mostra o horário de hoje. */
  funcionamento: FuncionamentoDiaDto[]
}

/** Tudo que a Home precisa em um pedido só. `versao` muda quando qualquer parte muda (cache no navegador). */
export interface SitePublicoDto {
  versao: string
  nome: string
  aparencia: AparenciaDto
  aviso: AvisoDto
  configuracao: ConfiguracaoPublicaDto
  categorias: CategoriaDto[]
  barbeiros: BarbeiroPublicoDto[]
  /** Valores públicos de integração desta barbearia; vazio = indisponível (sem login Google / sem aviso de notificações). */
  integracoes: IntegracoesDto
}

/** ID do cliente OAuth do Google e chave pública VAPID. Ambos são públicos por natureza. */
export interface IntegracoesDto {
  googleClientId: string
  vapidPublicKey: string
}

/** Permissões individuais, exceções ao padrão por cargo (docs/explore.md, 2.6). */
export interface PermissoesDto {
  recebeAvisos: boolean
}

/** Quem está logado no painel. Sem nenhum dado interno. */
export interface UsuarioSessaoDto {
  id: string
  nome: string
  email: string
  papel: Papel
  permissoes: PermissoesDto
  /** Cor do tema do painel de quem entrou (uma das de shared/marcas.ts). Não é a cor da marca do site. */
  corDoPainel: string
  /** O admin ainda precisa aceitar os Termos de uso (shared/termos.ts). Sempre `false` enquanto a exigência estiver desligada. */
  aceitePendente: boolean
}

export interface SessaoDto {
  usuario: UsuarioSessaoDto
}

/** Perfil de quem agenda. `conta` só existe para quem entrou com o Google; sem ela, a identidade é o ID do navegador. */
export interface PerfilClienteDto {
  conta: { email: string; nome: string } | null
  nome: string | null
  telefone: string | null
  /** O selo de verificado: só quem tem conta Google, ou seja, `googleSub` no banco (docs/explore.md, 2.6). */
  verificado: boolean
}

/** Login da equipe: a credencial (ID token) que o botão do Google entrega ao navegador. O e-mail tem de estar cadastrado na equipe. */
export interface LoginGooglePedidoDto {
  credencial: string
}

/** Limites do catálogo, usados pelo formulário do painel e pela validação do BFF. */
export const LIMITES_CATALOGO = {
  nomeCategoria: 60,
  subcategoria: 40,
  subcategoriasPorCategoria: 20,
  nomeServico: 80,
  descricaoServico: 300,
  precoMaximo: 100000,
  duracaoMaximaMin: 600,
  perguntasPorServico: 5,
  enunciadoPergunta: 100,
  opcoesPorPergunta: 10,
  rotuloOpcao: 60,
} as const

/** Categoria no painel: inclui as inativas, que o site público esconde. */
export interface CategoriaAdminDto {
  id: string
  nome: string
  ordem: number
  subcategorias: string[]
  ativa: boolean
}

export interface ServicoAdminDto extends ServicoDto {
  ativo: boolean
}

/** Todo o catálogo da barbearia, ativo ou não, em um pedido só. */
export interface CatalogoAdminDto {
  categorias: CategoriaAdminDto[]
  servicos: ServicoAdminDto[]
}

/**
 * Quantos meses (contando o de hoje) as estatísticas de serviços mostram dia a dia. Os meses anteriores já fechados
 * viram um resumo por mês (`estatisticasMensais`) e só aparecem somados por mês e por ano.
 */
export const MESES_COM_DETALHE_POR_DIA = 3

/** Um serviço no ranking. `percentual` é de 0 a 100 sobre o total de atendimentos do período. */
export interface ServicoRankeadoDto {
  servicoId: string
  nome: string
  quantidade: number
  receita: number
  percentual: number
}

/** Atendimentos de um serviço num dia: `dia` é "AAAA-MM-DD" no fuso da barbearia. `receita` soma o preço de cada atendimento. */
export interface AtendimentosDoDiaDto {
  dia: string
  servicoId: string
  quantidade: number
  receita: number
}

/** Atendimentos de um serviço num mês já fechado: `mes` é "AAAA-MM" no fuso da barbearia. */
export interface AtendimentosDoMesDto {
  mes: string
  servicoId: string
  quantidade: number
  receita: number
}

export interface NomeDoServicoDto {
  servicoId: string
  nome: string
}

/**
 * Só atendimento concluído conta (docs/explore.md, 7.1). Cada serviço de cada pessoa atendida é uma unidade.
 * O servidor manda os números crus: por dia nos últimos `MESES_COM_DETALHE_POR_DIA` meses e por mês nos anteriores
 * (sem sobreposição). A tela soma o período escolhido (semana, mês ou ano) e monta o ranking.
 */
export interface EstatisticasDeServicosDto {
  /** Hoje, "AAAA-MM-DD" no fuso da barbearia. */
  hoje: string
  /** Primeiro dia com dados (dia 1 do mês mais antigo, com ou sem detalhe por dia). Nada antes disso foi contado. */
  desde: string
  /** Primeiro dia com detalhe por dia (dia 1 do mês mais antigo coberto por `dias`). Antes dele só há `meses`. */
  desdeDoDetalhe: string
  /** Nome atual (o do atendimento mais recente) de cada serviço que aparece em `dias` ou `meses`. */
  servicos: NomeDoServicoDto[]
  /** Uma linha por dia e serviço com atendimento, do dia mais antigo ao mais novo, a partir de `desdeDoDetalhe`. */
  dias: AtendimentosDoDiaDto[]
  /** Uma linha por mês e serviço com atendimento, dos meses fechados anteriores a `desdeDoDetalhe`. */
  meses: AtendimentosDoMesDto[]
}

export interface CategoriaPedidoDto {
  nome: string
  subcategorias: string[]
  ativa: boolean
}

/** Pergunta enviada pelo painel. Sem `id` é pergunta nova: o BFF gera um id estável. */
export interface PerguntaPedidoDto {
  id?: string
  enunciado: string
  opcoes: OpcaoPerguntaDto[]
}

export interface ServicoPedidoDto {
  categoriaId: string
  subcategoria: string | null
  nome: string
  descricao: string
  preco: number
  duracaoBaseMin: number
  ativo: boolean
  perguntas: PerguntaPedidoDto[]
}

/** Limites da configuração, usados pelo formulário do painel e pela validação do BFF. */
export const LIMITES_CONFIGURACAO = {
  subtitulo: 80,
  mensagemAviso: 300,
  endereco: 200,
  intervaloAtendimentoMaxMin: 120,
  janelaSequenciaMaxHoras: 12,
  limiteAgendamentosAtivosMax: 20,
  diasParaAgendarMax: 60,
} as const

/** Configuração inteira da barbearia como o admin edita. `fusoHorario` só é lido: ainda não tem tela. */
export interface ConfiguracaoAdminDto {
  aparencia: AparenciaDto
  aviso: AvisoDto
  grade: GradeMinutos
  /** `true` = o atendimento ocupa só o horário da grade em que começa, mesmo que a duração passe dele. */
  ultrapassaGrade: boolean
  intervaloAtendimentoMin: number
  modoAgenda: ModoAgenda
  janelaSequencia: number
  modoConfirmacao: ModoConfirmacao
  clienteEscolheBarbeiro: boolean
  /** `true` = o cliente precisa entrar com o Google para agendar (ignorado enquanto a barbearia não tem login Google configurado). */
  exigeLoginParaAgendar: boolean
  /** Quantos dias o cliente pode marcar, contando hoje: 7 é hoje e os 6 dias seguintes. De 1 a `diasParaAgendarMax`. */
  diasParaAgendar: number
  limiteAgendamentosAtivos: number
  /** Só dígitos com código do país (ex.: 5511999998888), ou vazio enquanto não configurado. */
  whatsappBarbearia: string
  /** Endereço em texto livre (até `LIMITES_CONFIGURACAO.endereco`), ou vazio. */
  enderecoBarbearia: string
  /** Sempre 7 dias, de domingo (0) a sábado (6). */
  funcionamento: FuncionamentoDiaDto[]
  fusoHorario: string
}

export type ConfiguracaoPedidoDto = Omit<ConfiguracaoAdminDto, 'fusoHorario'>

/** Limites da equipe, usados pelo formulário do painel e pela validação do BFF. */
export const LIMITES_EQUIPE = {
  nome: 60,
  folgas: 100,
  motivoFolga: 60,
} as const

/** Folga em um dia específico. `data` em "AAAA-MM-DD" no fuso da barbearia. */
export interface FolgaDto {
  data: string
  motivo: string
}

/** Membro da equipe como o admin vê. */
export interface MembroAdminDto {
  id: string
  nome: string
  email: string
  papel: Papel
  ativo: boolean
  /** Aparece na agenda como barbeiro. */
  atende: boolean
  horarios: HorarioSemanalDto[]
  folgas: FolgaDto[]
  permissoes: PermissoesDto
}

/** Edição de um membro. O e-mail não muda. */
export interface MembroPedidoDto {
  nome: string
  papel: Papel
  ativo: boolean
  atende: boolean
  horarios: HorarioSemanalDto[]
  folgas: FolgaDto[]
  permissoes: PermissoesDto
}

export interface NovoMembroPedidoDto extends MembroPedidoDto {
  /** E-mail da conta Google com que a pessoa vai entrar. */
  email: string
}

/** Status do agendamento (docs/explore.md, seção 3). Só os dois primeiros ocupam a agenda. */
export const STATUS_AGENDAMENTO = ['PENDING_APPROVAL', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'] as const
export type StatusAgendamento = (typeof STATUS_AGENDAMENTO)[number]
export const STATUS_QUE_OCUPAM_AGENDA: readonly StatusAgendamento[] = ['PENDING_APPROVAL', 'CONFIRMED']

/** Limites do pedido de agendamento, usados pelo formulário do cliente e pela validação do BFF. */
export const LIMITES_AGENDAMENTO = {
  nomeCliente: 60,
  nomePessoa: 30,
  pessoas: 5,
  itensPorPessoa: 20,
  telefoneMinimoDigitos: 10,
  telefoneMaximoDigitos: 15,
} as const

/** Um serviço escolhido para uma pessoa. `respostas`: id da pergunta -> posição da opção em `opcoes`. */
export interface ItemDoPedidoDto {
  servicoId: string
  respostas: Record<string, number>
}

export interface PessoaDoPedidoDto {
  nome: string
  itens: ItemDoPedidoDto[]
}

/**
 * Pedido de `POST /agendamentos`. O cliente é reconhecido pelo cabeçalho `x-cliente-id` (UUID do navegador).
 * Duração e preço não vêm no pedido: o BFF recalcula tudo a partir do catálogo. `barbeiroId` nulo = qualquer barbeiro.
 * `telefone` só com dígitos e código do país (ex.: 5511999998888).
 */
export interface PedidoAgendamentoDto {
  nome: string
  telefone: string
  inicio: string
  barbeiroId: string | null
  pessoas: PessoaDoPedidoDto[]
}

/** Máximo de pessoas agendadas de uma vez pela equipe (`POST /painel/agendamentos`). */
export const MAXIMO_DE_AGENDAMENTOS_DA_EQUIPE = 20

/**
 * Uma pessoa agendada pela equipe: um barbeiro e um horário só dela, em qualquer dia (fora do expediente e do prazo do site).
 * `telefone` vazio quando a equipe ainda não tem o contato; senão só dígitos com código do país.
 * `data` ("AAAA-MM-DD") e `hora` ("HH:mm") são do relógio da barbearia: o servidor converte, o aparelho não adivinha o fuso.
 */
export interface AgendamentoDaEquipePedidoDto {
  nome: string
  telefone: string
  /** Quem a equipe escolheu na lista de clientes: o agendamento fica no cadastro dele em vez de criar outro cliente. Ausente = cliente novo. */
  clienteId?: string
  data: string
  hora: string
  barbeiroId: string
  itens: ItemDoPedidoDto[]
}

/** Pedido de `POST /painel/agendamentos` (só admin e gerente): cada pessoa vira um agendamento já confirmado. */
export interface AgendamentosDaEquipePedidoDto {
  agendamentos: AgendamentoDaEquipePedidoDto[]
}

/** Pedido de `PUT /painel/agendamentos/:codigo` (admin e gerente): muda dia, horário, barbeiro e serviços; o cliente e o código ficam. */
export type EdicaoDeAgendamentoPedidoDto = Pick<AgendamentoDaEquipePedidoDto, 'data' | 'hora' | 'barbeiroId' | 'itens'>

/** Pedido de `POST /painel/bloqueios`: bloqueia a hora cheia `hora` ("HH:00") de `data` para um barbeiro. Sem `barbeiroId`, vale quem está logado. */
export interface BloqueioPedidoDto {
  data: string
  hora: string
  barbeiroId?: string
}

export interface AgendamentosDaEquipeRespostaDto {
  /** Códigos curtos dos agendamentos criados, na ordem do pedido. */
  codigos: string[]
}

/** Cópia do que foi reservado: mudar o catálogo depois não altera o agendamento (docs/explore.md, 2.2). */
interface RespostaReservadaDto {
  pergunta: string
  opcao: string
}

export interface ServicoReservadoDto {
  /** Serviço do catálogo que originou a reserva: a edição pela equipe o usa para preencher o formulário. */
  servicoId: string
  nome: string
  preco: number
  duracaoMin: number
  respostas: RespostaReservadaDto[]
}

/** Um bloco por pessoa atendida, colados no atendimento seguido. */
export interface BlocoDoAgendamentoDto {
  pessoa: string
  barbeiroId: string | null
  barbeiroNome: string | null
  inicio: string
  fim: string
  servicos: ServicoReservadoDto[]
}

/** Agendamento como o cliente enxerga. `codigo` é o código curto que aparece na conversa do WhatsApp. */
export interface AgendamentoDto {
  codigo: string
  status: StatusAgendamento
  inicio: string
  fim: string
  duracaoMin: number
  preco: number
  blocos: BlocoDoAgendamentoDto[]
  criadoEm: string
  /** Horário bloqueado pela equipe (emergência): não é atendimento, não tem cliente e fica fora das estatísticas. */
  bloqueio: boolean
}

/** O que a equipe faz com um agendamento no painel (docs/explore.md, seção 3 e 2.5). */
export const ACOES_DO_AGENDAMENTO = ['ACEITAR', 'RECUSAR', 'CONCLUIR', 'FALTOU', 'CANCELAR'] as const
export type AcaoDoAgendamento = (typeof ACOES_DO_AGENDAMENTO)[number]

/** Agendamento como a equipe vê: com o cliente e as ações que **este** usuário pode fazer agora (o BFF decide, a tela só mostra). */
export interface AgendamentoPainelDto extends AgendamentoDto {
  /** `verificado`: o cliente entrou com a conta Google (o selo). */
  cliente: { nome: string; telefone: string; verificado: boolean }
  acoes: AcaoDoAgendamento[]
}

export interface AgendaDoPainelDto {
  /** Hoje, "AAAA-MM-DD" no fuso da barbearia: a tela não adivinha o dia pelo relógio do aparelho. */
  hoje: string
  fusoHorario: string
  /** Quantos dias o site oferece, contando hoje (`diasParaAgendar` da configuração): a Agenda do Mês esmaece os dias depois disso. */
  diasParaAgendar: number
  /**
   * Barbeiros ativos que atendem, em ordem de nome, para as abas de filtro da Agenda: independem do período carregado.
   * Vem vazio quando a barbearia não deixa o cliente escolher o barbeiro (`clienteEscolheBarbeiro`): sem escolha, sem filtro.
   */
  barbeiros: { id: string; nome: string }[]
  agendamentos: AgendamentoPainelDto[]
  /**
   * O contador da Agenda: agendamentos que esperam o "Aceitar" da equipe (modo de confirmação manual).
   * `null` para quem não recebe avisos (barbeiro sem a permissão): esse usuário não vê o contador.
   */
  pendentes: number | null
  /** Dias ("AAAA-MM-DD", fuso da barbearia) com pendência de hoje em diante, de qualquer período: dão as bolinhas das abas Dia, Semana e Mês. Vazio para quem não recebe avisos. */
  diasComPendencia: string[]
  /** Horário semanal de quem está logado: a grade do dia marca o almoço dele. Vazio para quem não atende. */
  meusHorarios: HorarioSemanalDto[]
}

/** Resposta de uma ação da equipe: o agendamento já no novo status e as pendências de agora, para a Agenda se ajustar sem buscar tudo de novo. */
export interface AcaoDoAgendamentoRespostaDto extends Pick<AgendaDoPainelDto, 'pendentes' | 'diasComPendencia'> {
  agendamento: AgendamentoPainelDto
}

/** Maior intervalo pedido de uma vez à agenda do painel. */
export const DIAS_MAXIMOS_DA_AGENDA = 62

/** Padrão de quantos dias o site oferece, contando hoje: Hoje e os 6 dias seguintes (docs/explore.md, 2.2). A barbearia ajusta em `diasParaAgendar`. */
export const DIAS_PARA_AGENDAR_PADRAO = 7

/** Duração total pedida em minutos: soma dos serviços (e das pessoas, no atendimento seguido). */
export const LIMITES_HORARIOS = { duracaoMaximaMin: 720 } as const

/** Um início livre. `inicio` em ISO UTC e `hora` "HH:mm" no fuso da barbearia. `barbeiroIds` só vem quando o cliente pode escolher o barbeiro. */
export interface HorarioLivreDto {
  inicio: string
  hora: string
  barbeiroIds: string[]
}

export interface DiaDeHorariosDto {
  /** "AAAA-MM-DD" no fuso da barbearia. */
  data: string
  horarios: HorarioLivreDto[]
}

export interface HorariosLivresDto {
  dias: DiaDeHorariosDto[]
}

/** Assinatura da barbearia como o admin a vê (página Assinatura). Valores em centavos; datas em ISO. */
export interface AssinaturaDto {
  periodo: 'gratis' | 'mensal'
  inicio: string
  /** Último dia em que a assinatura vale. */
  validaAte: string
  /** Funcionários (fora o admin) que a assinatura libera. `null`: o dono ainda não definiu e não há trava. */
  funcionariosPermitidos: number | null
  /** Funcionários ativos agora (fora o admin): o que já ocupa das vagas. */
  funcionariosAtivos: number
  /** Valor mensal do plano (admin + funcionários liberados, ou o preço fixo do Ilimitado). */
  mensalidadeCentavos: number
  /** `true` com a assinatura do Mercado Pago ativa (renova sozinha); `false` se o admin ainda não assinou ou cancelou. */
  renovacaoAutomatica: boolean
}

/** Um plano que o admin pode assinar. */
export interface PlanoParaAssinarDto {
  /** Funcionários (fora o admin) que o plano libera; é também a chave do plano. */
  funcionarios: number
  nome: string
  mensalidadeCentavos: number
}

export interface AssinaturaDoPainelDto {
  /** `null` enquanto o dono não definiu a assinatura desta barbearia. */
  assinatura: AssinaturaDto | null
  /** Usuários ativos agora, contando o admin: o "1" de "1/1". Vem mesmo sem assinatura definida. */
  usuariosEmUso: number
  planos: PlanoParaAssinarDto[]
}

/** POST /painel/assinatura/iniciar: o plano escolhido, pelos funcionários que ele libera (fora o admin). */
export interface IniciarAssinaturaPedidoDto {
  funcionarios: number
}

/** `checkoutUrl` é o checkout do Mercado Pago para autorizar a assinatura nova; `null` quando a assinatura que já cobre a barbearia só trocou de valor. */
export interface IniciarAssinaturaRespostaDto {
  checkoutUrl: string | null
}

/** POST /painel/assinatura/vinculo: o `preapproval_id` que o Mercado Pago põe na URL ao devolver o admin depois do checkout. */
export interface VinculoDaAssinaturaPedidoDto {
  preapprovalId: string
}

/** Barbearia que aparece na página do Eniv: o nome, o endereço do site dela e o logo (servido pelo próprio site dela). */
export interface ClienteDaVitrineDto {
  nome: string
  endereco: string
  logo: string
}

/** O que a página do Eniv precisa do servidor: o WhatsApp para pedir orçamento (vazio até o dono cadastrar) e as barbearias da vitrine. */
export interface PaginaDoEnivDto {
  whatsapp: string
  clientes: ClienteDaVitrineDto[]
}
