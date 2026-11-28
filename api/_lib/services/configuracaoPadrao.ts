import { ObjectId } from '../models/objectId.ts'
import { DIAS_PARA_AGENDAR_PADRAO } from '../../../shared/contracts.ts'
import { FUNCIONAMENTO_PADRAO } from '../../../shared/funcionamento.ts'
import { COR_PADRAO } from '../../../shared/marcas.ts'
import type { AvisoDoc, ConfiguracaoDoc } from '../models/documentos.ts'

const AVISO_PADRAO: AvisoDoc = { ativo: false, mensagem: '', tipo: 'INFO', inicio: null, fim: null }

/** Estilo, grade e modo da agenda: docs/explore.md, 2.3. */
const AGENDA_PADRAO = {
  estiloHorarios: 'REDONDO',
  grade: 15,
  intervaloAtendimentoMin: 0,
  modoAgenda: 'FREE',
  janelaSequencia: 3,
} as const satisfies Partial<ConfiguracaoDoc>

/** Configuração inicial de uma barbearia nova: valores do docs/explore.md (2.3, 2.5, 2.6). O admin ajusta no painel. */
export function criarConfiguracaoPadrao(tenant: string, nomeDaBarbearia: string): ConfiguracaoDoc {
  return {
    _id: new ObjectId(),
    tenant,
    aparencia: { subtitulo: nomeDaBarbearia, corPrincipal: COR_PADRAO },
    aviso: { ...AVISO_PADRAO },
    ...AGENDA_PADRAO,
    modoConfirmacao: 'AUTO',
    clienteEscolheBarbeiro: true,
    exigeLoginParaAgendar: false,
    diasParaAgendar: DIAS_PARA_AGENDAR_PADRAO,
    limiteAgendamentosAtivos: 1,
    whatsappBarbearia: '',
    enderecoBarbearia: '',
    prazoLiberacaoMin: 0,
    notificacoes: 'PRECISA_CONFIRMAR_CONTATO',
    funcionamento: [...FUNCIONAMENTO_PADRAO],
    fusoHorario: 'America/Sao_Paulo',
  }
}
