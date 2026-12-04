import type { DocumentoLegal } from '../tipos.ts'

/** Termos de uso do Eniv para quem contrata o serviço (o dono do negócio). */
export const TERMOS_ENIV: DocumentoLegal = {
  titulo: 'Termos de uso',
  atualizadoEm: '{{atualizadoEm}}',
  numerada: true,
  resumo: [
    'O Eniv é uma agenda online: você cadastra serviços, equipe e horários, e seus clientes agendam sozinhos.',
    'Os primeiros 45 dias são de teste, sem cobrança. A cobrança da assinatura ainda não foi ativada: quando for, você será avisado antes e nada será cobrado sem a sua concordância.',
    'Os dados dos seus clientes são responsabilidade do seu negócio; o Eniv os guarda e protege por você.',
  ],
  secoes: [
    {
      id: 'servico',
      titulo: 'O serviço',
      paragrafos: [
        'O Eniv, operado por {{identificacao}}, oferece um site de agendamento com o nome do seu negócio e um painel para gerenciar a agenda, os serviços, a equipe e os clientes.',
        'Estes termos valem para quem contrata o serviço e para a equipe que ele cadastra. Ao usar o painel, você declara que tem poderes para contratar em nome do negócio.',
      ],
    },
    {
      id: 'conta',
      titulo: 'Conta e acesso',
      paragrafos: [
        'O acesso ao painel é feito com a conta Google da pessoa cadastrada pelo negócio. Você é responsável por quem cadastra na equipe e pelo que ela faz no painel.',
        'Mantenha a sua conta Google protegida. Avise-nos se suspeitar de uso indevido.',
      ],
    },
    {
      id: 'teste-e-planos',
      titulo: 'Teste, planos e pagamento',
      paragrafos: [
        'O teste dura 45 dias, com todos os recursos, sem cobrança.',
        'A cobrança da assinatura ainda não foi ativada. Os valores da tabela de planos do site são os previstos: dependem do tamanho da equipe e podem mudar antes da ativação.',
        'Quando a cobrança começar, avisaremos você no painel e por e-mail com pelo menos 30 dias de antecedência, informando o valor e a forma de pagamento. Nada será cobrado sem a sua concordância, e você pode cancelar antes disso sem custo.',
      ],
    },
    {
      id: 'cancelamento',
      titulo: 'Cancelamento e reembolso',
      paragrafos: ['Você pode cancelar a qualquer momento, sem multa. As regras de reembolso estão na página Política de reembolso, que faz parte destes termos.'],
    },
    {
      id: 'uso-aceitavel',
      titulo: 'Uso aceitável',
      paragrafos: ['Você se compromete a não usar o Eniv para:'],
      itens: [
        'atividades ilegais ou que violem direitos de terceiros;',
        'enviar mensagens indesejadas (spam) ou enganosas a clientes;',
        'tentar acessar dados de outros negócios, derrubar ou sobrecarregar o serviço;',
        'copiar, revender ou fazer engenharia reversa do sistema.',
      ],
    },
    {
      id: 'dados-dos-clientes',
      titulo: 'Dados dos seus clientes',
      paragrafos: [
        'Perante a LGPD (Lei 13.709/2018), o seu negócio é o controlador dos dados dos clientes que agendam: você decide para que os usa e responde por isso. O Eniv é operador e trata esses dados só para executar o serviço, conforme estes termos e a Política de privacidade. Esta cláusula é o contrato de tratamento de dados entre você e o Eniv.',
        'Você deve informar seus clientes sobre o uso dos dados deles. O site de agendamento já traz a Política de privacidade e estes termos em um link visível.',
        'O Eniv se compromete a:',
      ],
      itens: [
        'tratar os dados dos seus clientes somente para fazer o agendamento funcionar, sem usá-los para outra finalidade nem vendê-los;',
        'manter medidas de segurança, como conexão protegida, WhatsApp criptografado, separação entre negócios e backup diário;',
        'usar apenas os serviços de terceiros listados na Política de privacidade (hospedagem, login do Google e notificações) e avisar se algum for acrescentado;',
        'ajudar você a atender pedidos dos titulares (acesso, correção e exclusão), em até 15 dias;',
        'avisar você sem demora se houver incidente de segurança que afete dados dos seus clientes;',
        'ao fim do contrato, apagar os dados ou devolvê-los a você, a seu pedido, salvo o que a lei exigir guardar.',
      ],
    },
    {
      id: 'vitrine',
      titulo: 'Exibição do seu negócio no site do Eniv',
      paragrafos: [
        'Ao aceitar estes termos, você autoriza o Eniv a exibir o nome e o logotipo do seu negócio, com link para o seu site, na página de apresentação do Eniv, como exemplo de cliente. Você declara ter o direito de usar esse nome e esse logotipo.',
        'Você pode retirar a autorização a qualquer momento escrevendo para {{email}}. O Eniv remove o seu negócio da página em até 5 dias.',
      ],
    },
    {
      id: 'disponibilidade',
      titulo: 'Disponibilidade do serviço',
      paragrafos: [
        'Trabalhamos para manter o Eniv no ar o tempo todo, mas pode haver paradas para manutenção ou por falhas fora do nosso controle. Não garantimos funcionamento ininterrupto.',
        'Avisaremos com antecedência as manutenções planejadas que possam afetar o uso.',
      ],
    },
    {
      id: 'responsabilidade',
      titulo: 'Limite de responsabilidade',
      paragrafos: [
        'O Eniv organiza agendamentos, mas não presta os serviços do seu negócio. Faltas, atrasos, preços e a qualidade do atendimento são responsabilidade do negócio e de quem o contrata.',
        'Na extensão permitida em lei, a responsabilidade do Eniv fica limitada ao valor pago pela assinatura nos 12 meses anteriores ao fato.',
      ],
    },
    {
      id: 'mudancas',
      titulo: 'Mudanças nos termos',
      paragrafos: ['Podemos atualizar estes termos. Avisaremos no painel e a nova data aparece no topo. Continuar usando o serviço depois do aviso significa aceitar a nova versão. Se não concordar, você pode cancelar.'],
    },
    {
      id: 'foro',
      titulo: 'Lei aplicável e foro',
      paragrafos: ['Estes termos seguem a lei brasileira. Fica eleito o foro da comarca de {{foro}} para resolver conflitos, ressalvado o foro do domicílio do consumidor quando a lei o garantir.'],
    },
    {
      id: 'contato',
      titulo: 'Contato',
      paragrafos: ['Dúvidas sobre estes termos: {{email}}.'],
    },
  ],
}
