import { MapPin } from 'lucide-react'
import { Card } from '@/components/ui/Card.tsx'
import { linkDoMapa, urlDoMapaIncorporado } from '@/lib/mapa.ts'

/** Endereço da barbearia com o Google Maps embutido (sem chave de API) e atalho para abrir o app de mapas. Sem endereço, não aparece. */
export function MapaDoEndereco({ endereco }: { endereco: string }) {
  if (endereco === '') return null
  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-2 text-text-default">
        <MapPin className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
        <p className="text-sm">{endereco}</p>
      </div>
      <iframe title={`Mapa: ${endereco}`} src={urlDoMapaIncorporado(endereco)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-56 w-full rounded-lg border-0" />
      <a href={linkDoMapa(endereco)} target="_blank" rel="noreferrer" className="block text-center text-sm font-semibold text-text-default underline">
        Abrir no Google Maps
      </a>
    </Card>
  )
}
