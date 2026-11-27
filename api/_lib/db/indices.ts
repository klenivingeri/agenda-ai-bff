import type { CreateIndexesOptions } from 'mongodb'
import type { NomeColecao } from '../models/schemas.ts'

export interface IndiceDeclarado {
  chaves: Record<string, 1 | -1>
  opcoes: CreateIndexesOptions
  /** Por que o índice existe: o que ele protege ou acelera. */
  motivo: string
}

/** Índices por coleção. Os `unique` protegem regras de negócio; os demais aceleram as consultas filtradas por tenant. */
export const INDICES_POR_COLECAO: Record<NomeColecao, IndiceDeclarado[]> = {
  barbearias: [
    { chaves: { tenant: 1 }, opcoes: { unique: true }, motivo: 'Um registro por tenant.' },
    {
      chaves: { dominios: 1 },
      // O filtro parcial é necessário: sem ele, todo `dominios: []` (ou ausente) entraria no índice como o mesmo valor e a segunda barbearia
      // sem domínio seria recusada. A busca por host é uma consulta pequena (dezenas de documentos), então não depende deste índice.
      opcoes: { unique: true, partialFilterExpression: { dominios: { $type: 'string' } } },
      motivo: 'Um host abre uma única barbearia; protege a resolução do tenant pelo Host.',
    },
  ],
  configuracoes: [{ chaves: { tenant: 1 }, opcoes: { unique: true }, motivo: 'Um documento de configuração por tenant.' }],
  categorias: [
    { chaves: { tenant: 1, nome: 1 }, opcoes: { unique: true }, motivo: 'Nome de categoria único por tenant.' },
    { chaves: { tenant: 1, ativa: 1, ordem: 1 }, opcoes: {}, motivo: 'Listagem do site público em ordem de exibição.' },
  ],
  servicos: [
    { chaves: { tenant: 1, categoriaId: 1, nome: 1 }, opcoes: { unique: true }, motivo: 'Nome de serviço único dentro da categoria.' },
    { chaves: { tenant: 1, ativo: 1, ordem: 1 }, opcoes: {}, motivo: 'Listagem do site público em ordem de exibição.' },
  ],
  equipe: [
    { chaves: { tenant: 1, email: 1 }, opcoes: { unique: true }, motivo: 'E-mail único por tenant; o login busca por ele.' },
    { chaves: { tenant: 1, ativo: 1, atende: 1 }, opcoes: {}, motivo: 'Listar os barbeiros que aparecem na agenda e no site.' },
  ],
  agendamentos: [
    { chaves: { tenant: 1, codigo: 1 }, opcoes: { unique: true }, motivo: 'Código curto único por tenant; a consulta de status busca por ele.' },
    { chaves: { tenant: 1, 'blocos.barbeiroId': 1, 'blocos.inicio': 1 }, opcoes: {}, motivo: 'Cálculo de disponibilidade e agenda do painel por barbeiro e horário.' },
    { chaves: { tenant: 1, clienteId: 1, criadoEm: -1 }, opcoes: {}, motivo: 'Meus agendamentos e contagem de agendamentos ativos do cliente.' },
  ],
  clientes: [{ chaves: { tenant: 1, clienteId: 1 }, opcoes: { unique: true }, motivo: 'Um cadastro por ID de navegador dentro do tenant.' }],
  estatisticasMensais: [{ chaves: { tenant: 1, mes: 1 }, opcoes: { unique: true }, motivo: 'Um resumo por mês e tenant; o fechamento grava só se o mês ainda não existe.' }],
  travasAgenda: [{ chaves: { tenant: 1 }, opcoes: { unique: true }, motivo: 'Uma trava por tenant; sem ela o upsert da transação criaria duplicatas.' }],
  inscricoesPush: [
    { chaves: { tenant: 1, endpoint: 1 }, opcoes: { unique: true }, motivo: 'Um registro por aparelho; reinscrever o mesmo aparelho só atualiza o dono e as chaves.' },
    { chaves: { tenant: 1, tipo: 1, donoId: 1 }, opcoes: {}, motivo: 'Achar todos os aparelhos de um cliente ou da equipe na hora de enviar o aviso.' },
  ],
}
