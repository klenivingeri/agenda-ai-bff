import { useState } from 'react'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { montarEndereco, type PartesDoEndereco } from '@/lib/cep.ts'
import { LIMITES_CONFIGURACAO } from '../../../../shared/contracts.ts'
import { useBuscaDeCep } from './useBuscaDeCep.ts'

interface CampoDeEnderecoProps {
  endereco: string
  aoMudar: (endereco: string) => void
}

/** CEP e número montam o endereço sozinhos (ViaCEP); o endereço segue em texto livre para ajustes. O CEP e o número não são guardados à parte. */
export function CampoDeEndereco({ endereco, aoMudar }: CampoDeEnderecoProps) {
  const [partes, definirPartes] = useState<PartesDoEndereco | null>(null)
  const [numero, definirNumero] = useState('')
  const { cep, erro, buscando, digitar } = useBuscaDeCep((encontradas) => { definirPartes(encontradas); aoMudar(montarEndereco({ ...encontradas, numero })) })
  const mudarNumero = (texto: string): void => {
    definirNumero(texto)
    if (partes) aoMudar(montarEndereco({ ...partes, numero: texto }))
  }

  return (
    <>
      <div className="grid grid-cols-[2fr_1fr] items-start gap-3">
        <CampoDeTexto rotulo="CEP" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" dica={buscando ? 'Buscando endereço…' : 'Preenche o endereço.'} erro={erro} value={cep} onChange={(e) => digitar(e.target.value)} />
        <CampoDeTexto rotulo="Número" inputMode="numeric" disabled={!partes} value={numero} onChange={(e) => mudarNumero(e.target.value)} />
      </div>
      <CampoDeTexto rotulo="Endereço da barbearia" dica="Aparece com o mapa do Google no agendamento do cliente. Pode ajustar à mão." maxLength={LIMITES_CONFIGURACAO.endereco} value={endereco} onChange={(e) => aoMudar(e.target.value)} />
    </>
  )
}
