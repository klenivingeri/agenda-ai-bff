import { LIMITES_CONFIGURACAO, TIPOS_AVISO, type TipoAviso } from '../../../../shared/contracts.ts'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import type { PropsDaAba } from './useFormularioDaConfiguracao.ts'

const ROTULO_DO_TIPO: Record<TipoAviso, string> = { INFO: 'Informação', ALERTA: 'Alerta' }

/** Aviso que o cliente vê ao entrar no site (docs/explore.md, 8.7). Início e fim são opcionais. */
export function AbaAviso({ campos, mudar }: PropsDaAba) {
  return (
    <div className="space-y-4">
      <Interruptor rotulo="Mostrar aviso ao entrar no site" descricao="Exibe a mensagem abaixo para o cliente assim que ele abre o site." marcado={campos.avisoAtivo} aoMudar={(avisoAtivo) => mudar({ avisoAtivo })} />
      <CampoDeTexto rotulo="Mensagem" maxLength={LIMITES_CONFIGURACAO.mensagemAviso} value={campos.avisoMensagem} onChange={(e) => mudar({ avisoMensagem: e.target.value })} />
      <CampoDeSelecao rotulo="Tipo" value={campos.avisoTipo} onChange={(e) => mudar({ avisoTipo: e.target.value as TipoAviso })}>
        {TIPOS_AVISO.map((tipo) => (
          <option key={tipo} value={tipo}>
            {ROTULO_DO_TIPO[tipo]}
          </option>
        ))}
      </CampoDeSelecao>
      <CampoDeTexto rotulo="Início" type="datetime-local" dica="Vazio mostra desde já." value={campos.avisoInicio} onChange={(e) => mudar({ avisoInicio: e.target.value })} />
      <CampoDeTexto rotulo="Fim" type="datetime-local" dica="Vazio mostra até você desligar." value={campos.avisoFim} onChange={(e) => mudar({ avisoFim: e.target.value })} />
    </div>
  )
}
