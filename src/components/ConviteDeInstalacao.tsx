import { Download, Share, X } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import type { ConviteDeInstalacao as TipoDeConvite } from '@/lib/instalacao.ts'
import { dispensar, instalar, useConviteDeInstalacao } from '@/services/instalacaoPwa.ts'

function AcaoDeInstalar({ convite }: { convite: TipoDeConvite }) {
  if (convite === 'nativo') {
    return (
      <Button className="w-full" onClick={() => void instalar()}>
        <Download aria-hidden="true" className="h-5 w-5" />
        Instalar app
      </Button>
    )
  }
  return (
    <p className="flex items-center gap-2 text-sm text-neutro-600">
      <Share aria-hidden="true" className="h-5 w-5 flex-none" />
      <span>Toque em Compartilhar e depois em &ldquo;Adicionar à Tela de Início&rdquo;.</span>
    </p>
  )
}

/**
 * Convite para instalar o app na tela inicial. Some sozinho quando não há o que oferecer (já instalado, navegador
 * sem suporte, ou o cliente dispensou). No iOS não há botão de instalar: mostramos o caminho pelo menu Compartilhar.
 */
export function ConviteDeInstalacao() {
  const convite = useConviteDeInstalacao()
  if (convite === 'nenhum') return null

  return (
    <Card className="space-y-3" role="region" aria-label="Instalar o aplicativo">
      <div className="flex items-start gap-3">
        <p className="min-w-0 flex-1 text-sm text-text-default">Instale o app na tela inicial para agendar e acompanhar seus horários com um toque.</p>
        <button type="button" aria-label="Dispensar convite para instalar" onClick={dispensar} className="-mr-2 -mt-2 flex h-11 w-11 flex-none items-center justify-center rounded-lg text-neutro-600 hover:bg-neutro-100">
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      <AcaoDeInstalar convite={convite} />
    </Card>
  )
}
