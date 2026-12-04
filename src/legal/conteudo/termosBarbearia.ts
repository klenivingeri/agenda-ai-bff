import type { DocumentoLegal } from '../tipos.ts'

/** Termos de uso do site de agendamento de cada negócio. `{{nome}}` é o nome do negócio. */
export const TERMOS_BARBEARIA: DocumentoLegal = {
  titulo: 'Termos de uso',
  atualizadoEm: '{{atualizadoEm}}',
  numerada: true,
  resumo: [
    'Aqui você escolhe os serviços e o horário em {{nome}}. O agendamento vale depois de confirmado pelo negócio.',
    'Informe dados verdadeiros e avise se não puder comparecer.',
  ],
  secoes: [
    {
      id: 'servico',
      titulo: 'O que este site faz',
      paragrafos: ['Este site permite pedir horários em {{nome}}. O atendimento é prestado por {{nome}}, e não pelo Eniv, que fornece apenas a plataforma de agendamento.'],
    },
    {
      id: 'agendamento',
      titulo: 'Como funciona o agendamento',
      paragrafos: [
        'Você escolhe os serviços e um horário disponível e informa nome e WhatsApp. O horário só é garantido depois da confirmação de {{nome}}, que você recebe pelo site, por notificação ou pelo WhatsApp.',
        'Preços e durações mostrados podem mudar. O valor final é o combinado no atendimento.',
      ],
    },
    {
      id: 'dados',
      titulo: 'Seus dados',
      paragrafos: ['Informe dados verdadeiros e um WhatsApp que seja seu. O uso dos seus dados está descrito na Política de privacidade.'],
    },
    {
      id: 'cancelamento',
      titulo: 'Cancelamentos e atrasos',
      paragrafos: ['Se não puder comparecer, cancele pelo site ou avise {{nome}} o quanto antes. Prazos e regras de atraso ou falta são definidos por {{nome}}.'],
    },
    {
      id: 'uso',
      titulo: 'Uso adequado',
      paragrafos: ['Não use o site para fazer agendamentos falsos, para bloquear horários sem intenção de comparecer ou para tentar acessar dados de outras pessoas. Podemos bloquear acessos que façam isso.'],
    },
    {
      id: 'mudancas',
      titulo: 'Mudanças',
      paragrafos: ['Estes termos podem mudar. A data da última atualização aparece no topo.'],
    },
    {
      id: 'contato',
      titulo: 'Contato',
      paragrafos: ['Dúvidas sobre o agendamento: fale com {{nome}}. Dúvidas sobre o sistema: {{email}}.'],
    },
  ],
}
