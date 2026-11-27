import { useCallback, useState } from 'react'
import { Bell, BellOff, X } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useRecurso } from '@/hooks/useRecurso.ts'
import { ativarPush, consultarAvisoDePush, dispensarAvisoDePush } from '@/services/pushService.ts'
import { useSite } from '@/site/siteContext.ts'

function useAtivacao(chaveVapid: string, aoAtivar: () => Promise<void>) {
  const { mostrar } = useToast()
  const [ativando, definirAtivando] = useState(false)

  const ativar = async (): Promise<void> => {
    definirAtivando(true)
    try {
      if (await ativarPush(chaveVapid)) mostrar('sucesso', 'Notificações ativadas neste aparelho.')
    } catch {
      mostrar('erro', 'Não foi possível ativar as notificações. Tente de novo.')
    } finally {
      definirAtivando(false)
      await aoAtivar()
    }
  }

  return { ativando, ativar }
}

function ConviteParaAtivar({ ativando, aoAtivar }: { ativando: boolean; aoAtivar: () => void }) {
  return (
    <>
      <p className="text-sm text-text-default">Ative as notificações para saber na hora quando a barbearia confirmar o seu horário.</p>
      <Button className="w-full" carregando={ativando} onClick={aoAtivar}>
        <Bell aria-hidden="true" className="h-5 w-5" />
        Ativar notificações
      </Button>
    </>
  )
}

function ExplicacaoDoBloqueio() {
  return (
    <p className="flex items-center gap-2 text-sm text-neutro-600">
      <BellOff aria-hidden="true" className="h-5 w-5 flex-none" />
      <span>As notificações estão bloqueadas neste navegador. Libere nas configurações do site para receber os avisos.</span>
    </p>
  )
}

/** Consulta o navegador com a chave VAPID da barbearia e entrega o estado do aviso com as ações dele. */
function useAvisoDePush() {
  const { vapidPublicKey } = useSite().site.integracoes
  const consultar = useCallback(() => consultarAvisoDePush(vapidPublicKey), [vapidPublicKey])
  const { estado, recarregar } = useRecurso(consultar)
  const { ativando, ativar } = useAtivacao(vapidPublicKey, recarregar)
  return { estado, recarregar, ativando, ativar }
}

/**
 * Convite para receber aviso no aparelho quando a barbearia confirmar o horário. Some sozinho quando não há o que
 * oferecer (sem suporte, já ativado, dispensado). Se o cliente negou antes, só explica onde reverter.
 */
export function AvisoDeNotificacoes() {
  const { estado, recarregar, ativando, ativar } = useAvisoDePush()
  if (estado.situacao !== 'pronto' || estado.dados === 'nenhum') return null

  const dispensar = (): void => {
    dispensarAvisoDePush()
    void recarregar()
  }

  return (
    <Card className="flex items-start gap-3" role="region" aria-label="Notificações do agendamento">
      <div className="min-w-0 flex-1 space-y-3">
        {estado.dados === 'ativar' ? <ConviteParaAtivar ativando={ativando} aoAtivar={() => void ativar()} /> : <ExplicacaoDoBloqueio />}
      </div>
      <button type="button" aria-label="Dispensar aviso de notificações" onClick={dispensar} className="-mr-2 -mt-2 flex h-11 w-11 flex-none items-center justify-center rounded-lg text-neutro-600 hover:bg-neutro-100">
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
    </Card>
  )
}
