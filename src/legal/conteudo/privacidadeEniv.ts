import type { DocumentoLegal } from '../tipos.ts'

/** Política do site do Eniv e do painel: fala com o dono do negócio e com a equipe dele. */
export const PRIVACIDADE_ENIV: DocumentoLegal = {
  titulo: 'Política de privacidade',
  atualizadoEm: '{{atualizadoEm}}',
  resumo: [
    'Guardamos só o que o Eniv precisa para funcionar: o e-mail da conta Google de quem usa o painel e os dados de cobrança da assinatura.',
    'O nome e o WhatsApp dos clientes de cada negócio pertencem ao negócio. Nós guardamos esses dados por conta dele, com o WhatsApp criptografado.',
    'Não usamos rastreadores de publicidade nem vendemos dados.',
    'Você pode pedir acesso, correção ou exclusão dos seus dados pelo e-mail {{emailDePrivacidade}}.',
  ],
  secoes: [
    {
      id: 'quem-somos',
      titulo: 'Quem somos',
      paragrafos: ['O Eniv é um serviço de agendamento online operado por {{identificacao}}. Contato: {{email}}.'],
    },
    {
      id: 'papeis',
      titulo: 'Quem decide sobre cada dado',
      paragrafos: [
        'Para os dados de quem contrata o Eniv (o dono do negócio e a equipe), o Eniv é o controlador: nós decidimos como esses dados são usados.',
        'Para os dados dos clientes que agendam num negócio, o controlador é o próprio negócio. O Eniv atua como operador: guarda e processa esses dados só para fazer o agendamento funcionar, seguindo as instruções do negócio.',
      ],
    },
    {
      id: 'dados',
      titulo: 'Dados que coletamos',
      paragrafos: ['Coletamos apenas os dados abaixo.'],
      itens: [
        'Conta Google de quem acessa o painel: nome e e-mail. Não guardamos senha.',
        'Cobrança da assinatura, quando for ativada: o plano contratado e o status do pagamento. Os dados do cartão ou do Pix ficam com o Mercado Pago e não passam pelos nossos servidores.',
        'Dados do negócio cadastrados por você: nome, serviços, equipe e horários.',
        'Dados dos clientes finais, por conta do negócio: nome, WhatsApp, e-mail da conta Google (quando o cliente entra com ela) e o histórico de agendamentos.',
        'Dados técnicos mínimos para o serviço funcionar e se manter seguro, como o endereço IP em registros de acesso.',
      ],
    },
    {
      id: 'finalidades',
      titulo: 'Para que usamos e em que base legal',
      paragrafos: ['Cada uso tem uma base legal da Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018).'],
      itens: [
        'Prestar o serviço contratado: criar a conta, mostrar a agenda, registrar agendamentos e enviar avisos. Base: execução de contrato.',
        'Cobrar a assinatura e emitir os documentos fiscais. Base: execução de contrato e obrigação legal.',
        'Manter o serviço seguro, evitar fraudes e abusos. Base: legítimo interesse.',
        'Enviar notificações no celular, apenas se você ou o cliente aceitar no navegador. Base: consentimento, que pode ser retirado a qualquer momento nas configurações do navegador.',
      ],
    },
    {
      id: 'compartilhamento',
      titulo: 'Com quem compartilhamos',
      paragrafos: ['Compartilhamos dados somente com quem é necessário para o serviço funcionar.'],
      itens: [
        'Google: para o login com a conta Google.',
        'Mercado Pago: para processar o pagamento da assinatura, quando a cobrança for ativada.',
        'Magalu Cloud: hospedagem do servidor e do banco de dados, em data center no Brasil.',
        'Serviços de notificação dos navegadores (Web Push), quando você ativa os avisos.',
        'Autoridades públicas, quando a lei exigir.',
      ],
    },
    {
      id: 'cookies',
      titulo: 'Cookies e armazenamento no aparelho',
      paragrafos: [
        'Usamos apenas o que é essencial para o serviço funcionar. Por isso não mostramos um aviso para aceitar cookies.',
      ],
      itens: [
        'Cookie de sessão do painel: mantém você conectado. É protegido contra leitura por scripts e só trafega por conexão segura.',
        'Cookie de identificação do cliente: guarda quem está agendando, por até 30 dias, para ele ver os próprios agendamentos.',
        'Armazenamento local do navegador: lembra preferências, como o tema claro ou escuro, e o último contato digitado.',
      ],
    },
    {
      id: 'seguranca',
      titulo: 'Como protegemos os dados',
      paragrafos: ['Adotamos medidas técnicas razoáveis, sem prometer que o risco é zero.'],
      itens: [
        'Conexão protegida (HTTPS) em todos os endereços.',
        'WhatsApp dos clientes criptografado no banco de dados.',
        'Dados de cada negócio separados dos de outros negócios.',
        'Backup diário do banco de dados.',
      ],
    },
    {
      id: 'retencao',
      titulo: 'Por quanto tempo guardamos',
      paragrafos: [
        'Guardamos os dados enquanto a conta estiver ativa. Depois do cancelamento, eliminamos ou anonimizamos os dados, exceto o que a lei nos obriga a manter, como registros fiscais e de cobrança.',
      ],
    },
    {
      id: 'direitos',
      titulo: 'Seus direitos',
      paragrafos: ['A LGPD garante a você, como titular dos dados, os direitos abaixo. Para exercer qualquer um, escreva para {{emailDePrivacidade}}. Respondemos em até 15 dias.'],
      itens: [
        'Confirmar que tratamos seus dados e acessá-los.',
        'Corrigir dados incompletos ou desatualizados.',
        'Pedir a anonimização, o bloqueio ou a exclusão de dados desnecessários.',
        'Pedir a portabilidade dos dados.',
        'Retirar o consentimento, quando essa for a base do tratamento.',
        'Reclamar à Autoridade Nacional de Proteção de Dados (ANPD).',
      ],
    },
    {
      id: 'clientes-dos-negocios',
      titulo: 'Se você é cliente de um negócio que usa o Eniv',
      paragrafos: ['Os pedidos sobre os seus dados de agendamento devem ir primeiro ao negócio, que é o controlador. Se preferir, escreva para nós e encaminhamos.'],
    },
    {
      id: 'mudancas',
      titulo: 'Mudanças nesta política',
      paragrafos: ['Quando mudarmos esta política, atualizamos a data no topo. Mudanças importantes serão avisadas no painel.'],
    },
    {
      id: 'contato',
      titulo: 'Contato',
      paragrafos: ['Encarregado pelo tratamento de dados: {{emailDePrivacidade}}. Outros assuntos: {{email}}.'],
    },
  ],
}
