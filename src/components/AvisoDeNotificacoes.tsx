import { useCallback, useState } from 'react'
import { Bell, BellOff, X } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useRecurso } from '@/hooks/useRecurso.ts'
import type { DestinoDoPush } from '@/lib/push.ts'
import { ativarPush, consultarAvisoDePush, dispensarAvisoDePush } from '@/services/pushService.ts'
import { useSite } from '@/site/siteContext.ts'

function useAtivacao(chaveVapid: string, destino: DestinoDoPush, aoAtivar: () => Promise<void>) {
  const { mostrar } = useToast()
  const [ativando, definirAtivando] = useState(false)

  const ativar = async (): Promise<void> => {
    definirAtivando(true)
    try {
      if (await ativarPush(chaveVapid, destino)) mostrar('sucesso', 'Notificações ativadas neste aparelho.')
    } catch {
      mostrar('erro', 'Não foi possível ativar as notificações. Tente de novo.')
    } finally {
      definirAtivando(false)
      await aoAtivar()
    }
  }

  return { ativando, ativar }
}

const CONVITE: Record<DestinoDoPush, string> = {
  cliente: 'Ative as notificações para saber na hora quando a barbearia confirmar o seu horário.',
  equipe: 'Ative as notificações neste aparelho para ser avisado na hora de um novo agendamento (conforme os avisos definidos em Configuração).',
}

function ConviteParaAtivar({ destino, ativando, aoAtivar }: { destino: DestinoDoPush; ativando: boolean; aoAtivar: () => void }) {
  return (
    <>
      <p className="pr-9 text-sm text-text-default">{CONVITE[destino]}</p>
      <Button className="w-full" carregando={ativando} onClick={aoAtivar}>
        <Bell aria-hidden="true" className="h-5 w-5" />
        Ativar notificações
      </Button>
    </>
  )
}

function ExplicacaoDoBloqueio() {
  return (
    <p className="flex items-center gap-2 pr-9 text-sm text-neutro-600">
      <BellOff aria-hidden="true" className="h-5 w-5 flex-none" />
      <span>As notificações estão bloqueadas neste navegador. Libere nas configurações do site para receber os avisos.</span>
    </p>
  )
}

/** Consulta o navegador com a chave VAPID da barbearia e entrega o estado do aviso com as ações dele. */
function useAvisoDePush(destino: DestinoDoPush) {
  const { vapidPublicKey } = useSite().site.integracoes
  const consultar = useCallback(() => consultarAvisoDePush(vapidPublicKey, destino), [vapidPublicKey, destino])
  const { estado, recarregar } = useRecurso(consultar)
  const { ativando, ativar } = useAtivacao(vapidPublicKey, destino, recarregar)
  return { estado, recarregar, ativando, ativar }
}

/**
 * Convite para receber aviso no aparelho: o cliente, quando a barbearia confirmar o horário; a equipe, a cada agendamento novo.
 * Some sozinho quando não há o que oferecer (sem suporte, já ativado, dispensado). Se o usuário negou antes, só explica onde reverter.
 */
export function AvisoDeNotificacoes({ para = 'cliente' }: { para?: DestinoDoPush }) {
  const { estado, recarregar, ativando, ativar } = useAvisoDePush(para)
  if (estado.situacao !== 'pronto' || estado.dados === 'nenhum') return null

  const dispensar = (): void => {
    dispensarAvisoDePush(para)
    void recarregar()
  }

  return (
    <Card className="relative space-y-3" role="region" aria-label={para === 'cliente' ? 'Notificações do agendamento' : 'Notificações de novos agendamentos'}>
      <button type="button" aria-label="Dispensar aviso de notificações" onClick={dispensar} className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-lg text-neutro-600 hover:bg-neutro-100">
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
      {estado.dados === 'ativar' ? <ConviteParaAtivar destino={para} ativando={ativando} aoAtivar={() => void ativar()} /> : <ExplicacaoDoBloqueio />}
    </Card>
  )
}
