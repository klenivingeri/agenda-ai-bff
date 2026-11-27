import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { DIAS_DA_SEMANA } from '../equipe/camposDoMembro.ts'
import type { CamposDoFuncionamento } from './camposDoFuncionamento.ts'
import type { PropsDaAba } from './useFormularioDaConfiguracao.ts'

interface LinhaProps {
  nome: string
  dia: CamposDoFuncionamento
  aoMudar: (parcial: Partial<CamposDoFuncionamento>) => void
}

function LinhaDoDia({ nome, dia, aoMudar }: LinhaProps) {
  return (
    <li className="space-y-2 rounded-lg ring-1 ring-neutro-200 p-3">
      <Interruptor rotulo={nome} marcado={dia.aberto} aoMudar={(aberto) => aoMudar({ aberto })} />
      {dia.aberto && (
        <div className="grid grid-cols-2 gap-3">
          <CampoDeTexto rotulo={`${nome}: abre`} type="time" value={dia.inicio} onChange={(e) => aoMudar({ inicio: e.target.value })} />
          <CampoDeTexto rotulo={`${nome}: fecha`} type="time" value={dia.fim} onChange={(e) => aoMudar({ fim: e.target.value })} />
        </div>
      )}
    </li>
  )
}

/** Dias e horas em que a barbearia abre. Ninguém da equipe trabalha fora disso (cada barbeiro ajusta o seu na Equipe). */
export function AbaFuncionamento({ campos, mudar }: PropsDaAba) {
  const mudarDia = (indice: number, parcial: Partial<CamposDoFuncionamento>) =>
    mudar({ funcionamento: campos.funcionamento.map((dia, i) => (i === indice ? { ...dia, ...parcial } : dia)) })

  return (
    <ul className="space-y-2" aria-label="Horário de funcionamento">
      {campos.funcionamento.map((dia, indice) => (
        <LinhaDoDia key={DIAS_DA_SEMANA[indice]} nome={DIAS_DA_SEMANA[indice] ?? ''} dia={dia} aoMudar={(parcial) => mudarDia(indice, parcial)} />
      ))}
    </ul>
  )
}
