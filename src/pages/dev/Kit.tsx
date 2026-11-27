import { AlternarTema } from '@/components/AlternarTema.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { KitAbas, KitBotoes, KitCampos, KitEstados, KitMarca, KitSobreposicoes } from './kitSecoes.tsx'

/** Página interna para conferir o kit de interface nas três larguras. Só existe em desenvolvimento. */
export function Kit() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4">
      <PageHeader titulo="Kit de interface" descricao="Só em desenvolvimento." acoes={<AlternarTema />} />
      <KitMarca />
      <KitBotoes />
      <KitAbas />
      <KitCampos />
      <KitEstados />
      <KitSobreposicoes />
    </div>
  )
}
