import type { DocumentoLegal } from '../tipos.ts'

/** Política mostrada no site de cada negócio: fala com o cliente que agenda. `{{nome}}` é o nome do negócio. */
export const PRIVACIDADE_BARBEARIA: DocumentoLegal = {
  titulo: 'Política de privacidade',
  atualizadoEm: '{{atualizadoEm}}',
  resumo: [
    'Para agendar, {{nome}} precisa do seu nome e do seu WhatsApp. É para confirmar o horário e avisar você, nada além disso.',
    'Você pode entrar com a conta Google para ver seus agendamentos em qualquer aparelho.',
    'Não vendemos seus dados nem usamos rastreadores de publicidade.',
    'Para pedir acesso, correção ou exclusão, fale com {{nome}} ou escreva para {{emailDePrivacidade}}.',
  ],
  secoes: [
    {
      id: 'quem-cuida',
      titulo: 'Quem cuida dos seus dados',
      paragrafos: [
        '{{nome}} é o responsável (controlador) pelos dados que você informa ao agendar.',
        'A plataforma de agendamento é fornecida pelo Eniv (operado por {{identificacao}}), que guarda e processa esses dados por conta de {{nome}} (operador).',
      ],
    },
    {
      id: 'dados',
      titulo: 'Quais dados coletamos',
      paragrafos: [],
      itens: [
        'Nome e WhatsApp, informados por você ao agendar.',
        'Nome e e-mail da conta Google, se você escolher entrar com ela. O Google recebe a informação de que você entrou, conforme a política dele.',
        'Os serviços, a data e o horário dos seus agendamentos e o status de cada um.',
        'Um identificador no seu navegador, para reconhecer você quando agenda sem entrar.',
      ],
    },
    {
      id: 'uso',
      titulo: 'Para que usamos',
      paragrafos: ['Usamos seus dados para registrar o agendamento, confirmar o horário, avisar você sobre mudanças e permitir que você consulte e cancele seus horários. A base legal é a execução do serviço que você pediu.'],
    },
    {
      id: 'whatsapp',
      titulo: 'Contato por WhatsApp',
      paragrafos: ['{{nome}} pode usar o seu WhatsApp para falar sobre o agendamento. O WhatsApp fica guardado de forma criptografada no sistema.'],
    },
    {
      id: 'avisos',
      titulo: 'Avisos no celular',
      paragrafos: ['Só enviamos notificações no aparelho se você aceitar quando o navegador perguntar. Você pode desativar nas configurações do navegador a qualquer momento.'],
    },
    {
      id: 'cookies',
      titulo: 'Cookies e armazenamento',
      paragrafos: ['Usamos só o essencial: um cookie que identifica você, por até 30 dias, e o armazenamento do navegador para lembrar o tema e o último contato digitado. Sem cookies de publicidade ou de análise.'],
    },
    {
      id: 'compartilhamento',
      titulo: 'Com quem compartilhamos',
      paragrafos: ['Com o Eniv, que hospeda o sistema na Magalu Cloud, no Brasil; com o Google, se você usar o login dele; e com autoridades, quando a lei exigir. Não vendemos dados.'],
    },
    {
      id: 'retencao',
      titulo: 'Por quanto tempo guardamos',
      paragrafos: ['Guardamos o histórico de agendamentos enquanto {{nome}} usar o sistema e for necessário para o atendimento, ou pelo prazo que a lei exigir. Você pode pedir a exclusão antes disso.'],
    },
    {
      id: 'direitos',
      titulo: 'Seus direitos',
      paragrafos: ['Pela LGPD (Lei 13.709/2018), você pode pedir a qualquer momento:'],
      itens: [
        'confirmação de que tratamos seus dados e acesso a eles;',
        'correção de dados incorretos;',
        'exclusão ou anonimização dos dados;',
        'portabilidade dos dados;',
        'informação sobre com quem compartilhamos;',
        'retirada do consentimento, quando for a base do tratamento.',
      ],
    },
    {
      id: 'contato',
      titulo: 'Como pedir',
      paragrafos: ['Fale diretamente com {{nome}} ou escreva para {{emailDePrivacidade}}, e encaminhamos o pedido. Respondemos em até 15 dias.'],
    },
  ],
}
