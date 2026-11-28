import { BellRing, CalendarClock, ChartNoAxesColumn, CreditCard, Globe, KeyRound, Lock, Palette, Smartphone, Sparkles, Users, type LucideIcon } from 'lucide-react'

/** Todo o texto fixo da página do Eniv fica aqui, separado do desenho, para ajustar a fala sem mexer nos componentes. */

export interface ItemComIcone {
  icone: LucideIcon
  titulo: string
  texto: string
}

export const PILARES: readonly ItemComIcone[] = [
  { icone: Sparkles, titulo: 'Simples', texto: 'O cliente escolhe o serviço e o horário e pronto. Sem baixar aplicativo e sem cadastro complicado.' },
  { icone: CalendarClock, titulo: 'Fácil', texto: 'Você configura serviços, equipe e horários em minutos, pelo celular ou pelo computador.' },
  { icone: Lock, titulo: 'Seguro', texto: 'Telefones criptografados, acesso só com a conta Google e os dados de cada negócio bem separados.' },
]

export const RECURSOS: readonly ItemComIcone[] = [
  { icone: BellRing, titulo: 'Avisos no celular', texto: 'A equipe é avisada na hora de cada agendamento novo, e o cliente, quando o horário é confirmado.' },
  { icone: Smartphone, titulo: 'App instalável', texto: 'Seus clientes colocam o seu negócio na tela inicial do celular, com o logo e o nome da sua marca.' },
  { icone: KeyRound, titulo: 'Entrada com Google', texto: 'Sem senha para lembrar. O cliente entra com a conta Google e o contato dele fica verificado.' },
  { icone: Globe, titulo: 'Seu endereço', texto: 'O nome do seu negócio vira o nome do seu site, no Eniv ou no seu domínio. Mais profissional e fácil de lembrar.' },
  { icone: Users, titulo: 'Equipe com papéis', texto: 'Admin, gerente e profissional: cada um vê só o que precisa, com horários e folgas individuais.' },
  { icone: ChartNoAxesColumn, titulo: 'Números do negócio', texto: 'Quantos atendimentos, quais serviços mais saem e como cada profissional está indo.' },
  { icone: Palette, titulo: 'Sua marca', texto: 'Nome e logo do seu negócio em tudo, com tema claro e escuro.' },
  { icone: CreditCard, titulo: 'Plano transparente', texto: 'Você vê no painel o plano, o valor e até quando vale, e pede mais vagas quando a equipe cresce.' },
]

export const FATOS_DE_SEGURANCA: readonly string[] = [
  'Acesso ao painel só com a conta Google de quem o negócio cadastrou. Nenhuma senha guardada ou vazada.',
  'O WhatsApp dos clientes é criptografado no banco de dados.',
  'Cada negócio enxerga somente os próprios dados, nunca os de outro.',
  'Conexão protegida (HTTPS) em todos os endereços, com certificado renovado sozinho.',
  'Backup diário do banco de dados.',
]

export const PASSOS_DO_CLIENTE: readonly string[] = [
  'Escolhe os serviços, com o preço e o tempo na tela',
  'Vê só os horários em que tudo cabe',
  'Agenda para mais de uma pessoa de uma vez',
  'Recebe o aviso quando o horário é confirmado',
]

export const DESTAQUES_DO_PAINEL: readonly string[] = [
  'Agenda do dia, da semana e do mês, com pendências em destaque',
  'Serviços com perguntas, preços e durações',
  'Equipe, horários e folgas de cada profissional',
  'Clientes com o contato verificado',
  'Estatísticas de atendimentos e de serviços',
]
