import type { DocumentoLegal } from '../tipos.ts'

/** Cancelamento e reembolso do Eniv. A cobrança ainda não existe: quando começar, esta página deve ganhar as regras de devolução. */
export const REEMBOLSO_ENIV: DocumentoLegal = {
  titulo: 'Política de cancelamento e reembolso',
  atualizadoEm: '{{atualizadoEm}}',
  resumo: [
    'Hoje não há cobrança: os 45 dias de teste são gratuitos.',
    'Você pode cancelar quando quiser, sem multa e sem fidelidade.',
    'Quando a cobrança for ativada, avisamos antes e esta página passa a trazer as regras de reembolso.',
  ],
  secoes: [
    {
      id: 'teste',
      titulo: 'Período de teste',
      paragrafos: ['Os primeiros 45 dias são de teste, com todos os recursos e sem cobrança. Se você não assinar, a conta deixa de funcionar ao fim do teste, sem custo.'],
    },
    {
      id: 'cancelar',
      titulo: 'Como cancelar',
      paragrafos: [
        'Você cancela quando quiser, sem multa e sem fidelidade, escrevendo para {{email}} com o nome do seu negócio. Não cobramos pelo cancelamento.',
      ],
    },
    {
      id: 'cobranca',
      titulo: 'Quando a cobrança começar',
      paragrafos: [
        'A assinatura paga ainda não foi ativada. Antes de cobrar qualquer valor, avisaremos você com antecedência e só cobraremos com a sua concordância.',
        'Nesse momento, esta página será atualizada com as regras de devolução, que respeitarão o Código de Defesa do Consumidor. Cobranças feitas por engano ou em duplicidade serão sempre devolvidas.',
      ],
    },
  ],
}
