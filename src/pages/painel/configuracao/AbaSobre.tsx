import { mascararTelefone } from '@/lib/telefone.ts'
import { LIMITES_CONFIGURACAO } from '../../../../shared/contracts.ts'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { SeletorDeMarca } from '@/components/SeletorDeMarca.tsx'
import { CampoDeEndereco } from './CampoDeEndereco.tsx'
import type { PropsDaAba } from './useFormularioDaConfiguracao.ts'

/** Cor da marca: os cinco tons saem dela (docs/explore.md, 8.2). */
function CampoDaMarca({ campos, mudar }: PropsDaAba) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Cor da marca</p>
      <SeletorDeMarca valor={campos.corPrincipal} onChange={(corPrincipal) => mudar({ corPrincipal })} />
      <p className="text-xs text-neutro-500">Os botões e destaques do site usam esta cor. No tema escuro ela clareia sozinha.</p>
    </div>
  )
}

/** Sobre a barbearia: subtítulo e cor da marca da Home, WhatsApp e endereço (que vira o mapa no agendamento do cliente). */
export function AbaSobre(props: PropsDaAba) {
  const { campos, mudar } = props
  return (
    <div className="space-y-4">
      <CampoDeTexto rotulo="Subtítulo" dica="Aparece abaixo do nome na Home." maxLength={LIMITES_CONFIGURACAO.subtitulo} value={campos.subtitulo} onChange={(e) => mudar({ subtitulo: e.target.value })} />
      <CampoDaMarca {...props} />
      <CampoDeTexto rotulo="WhatsApp da barbearia" type="tel" dica="Com DDD. Ex.: (11) 99999-8888." value={campos.whatsappBarbearia} onChange={(e) => mudar({ whatsappBarbearia: mascararTelefone(e.target.value) })} />
      <CampoDeEndereco endereco={campos.enderecoBarbearia} aoMudar={(enderecoBarbearia) => mudar({ enderecoBarbearia })} />
    </div>
  )
}
