import { BotaoGoogle } from '@/components/BotaoGoogle.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Spinner } from '@/components/ui/Spinner.tsx'
import { useEntradaComGoogle } from '@/conta/useEntradaComGoogle.ts'

/**
 * Botão do Google com o "Entrando…" e o erro embaixo. Sem sair da página: ao entrar, a conta chega ao contexto
 * (`useConta`) e quem usa este bloco decide o que mostrar no lugar.
 */
export function EntradaComGoogle({ clientId }: { clientId: string }) {
  const { erro, entrando, receber, falhar } = useEntradaComGoogle(() => undefined)

  return (
    <div className="flex flex-col items-center gap-2">
      <BotaoGoogle clientId={clientId} aoReceber={receber} aoFalhar={falhar} />
      {entrando && <p role="status" className="flex items-center gap-2 text-sm text-neutro-500"><Spinner /> Entrando…</p>}
      <MensagemDeErro mensagem={erro} />
    </div>
  )
}
