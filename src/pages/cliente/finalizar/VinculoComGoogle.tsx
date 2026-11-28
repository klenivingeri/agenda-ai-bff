import { EntradaComGoogle } from '@/components/EntradaComGoogle.tsx'

/** Só o botão do Google acima do "Confirmar". O aviso de que o vínculo é necessário aparece ao confirmar sem ter vinculado. */
export function VinculoComGoogle({ clientId }: { clientId: string }) {
  return (
    <section aria-label="Vincular conta Google">
      <EntradaComGoogle clientId={clientId} />
    </section>
  )
}
