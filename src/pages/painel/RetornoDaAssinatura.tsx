import { useCallback } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { classesDoBotao } from '@/components/ui/Button.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { vincularAssinatura } from '@/services/assinaturaService.ts'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

const SEM_ASSINATURA = 'O Mercado Pago não informou a assinatura. Abra a página Assinatura e confira o plano.'

/**
 * Para onde o Mercado Pago devolve o admin depois do checkout (`?preapproval_id=...`). Liga a assinatura à barbearia e leva à página Assinatura.
 * Repetir a chamada (F5, efeito duplo do StrictMode) só sincroniza de novo.
 */
export function RetornoDaAssinatura() {
  const [parametros] = useSearchParams()
  const preapprovalId = parametros.get('preapproval_id')
  const vincular = useCallback(() => (preapprovalId ? vincularAssinatura(preapprovalId) : Promise.reject(new Error(SEM_ASSINATURA))), [preapprovalId])
  const { estado } = useRecursoDoPainel(vincular)
  if (estado.situacao === 'pronto') return <Navigate to="/painel/assinatura" replace />
  return (
    <>
      <PageHeader titulo="Assinatura" />
      {estado.situacao === 'carregando' && <div aria-busy="true" aria-label="Confirmando a assinatura"><Skeleton /></div>}
      {estado.situacao === 'erro' && (
        <>
          <ErrorState mensagem={estado.mensagem} />
          <Link to="/painel/assinatura" className={classesDoBotao('secundario', 'normal', 'mt-4')}>Ver a assinatura</Link>
        </>
      )}
    </>
  )
}
