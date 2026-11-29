import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { buscarAssinatura } from '@/services/assinaturaService.ts'
import { ResumoDaAssinatura } from './assinatura/ResumoDaAssinatura.tsx'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

/** Assinatura: plano atual, até quando vale, usuários e os planos para assinar no Mercado Pago. Só o admin. */
export function Assinatura() {
  const { estado, tentarDeNovo } = useRecursoDoPainel(buscarAssinatura)
  return (
    <>
      <PageHeader titulo="Assinatura" />
      {estado.situacao === 'carregando' && (
        <div className="space-y-2" aria-busy="true" aria-label="Carregando a assinatura">
          <Skeleton />
          <Skeleton />
        </div>
      )}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && <ResumoDaAssinatura dados={estado.dados} aoTrocar={() => void tentarDeNovo()} />}
    </>
  )
}
