import { useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { FUNCIONARIOS_DO_PLANO_PADRAO } from '../../../shared/assinatura.ts'
import type { AssinaturaDoPainelDto } from '../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { descreverViradaDaFatura } from '@/lib/assinatura.ts'
import { buscarAssinatura } from '@/services/assinaturaService.ts'
import { ModalDePlanos } from './assinatura/ModalDePlanos.tsx'
import { ResumoDaAssinatura } from './assinatura/ResumoDaAssinatura.tsx'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

/** Resumo mais o botão Upgrade, que abre os planos para pedir a subida (quem troca o plano é o dono do sistema). */
function AssinaturaPronta({ dados, aoMudar }: { dados: AssinaturaDoPainelDto; aoMudar: () => void }) {
  const [escolhendoPlano, setEscolhendoPlano] = useState(false)
  const atual = dados.assinatura?.funcionariosPermitidos ?? FUNCIONARIOS_DO_PLANO_PADRAO
  return (
    <>
      <PageHeader titulo="Assinatura" acoes={<Button variante="secundario" onClick={() => setEscolhendoPlano(true)}><ArrowUp aria-hidden="true" className="h-4 w-4" /> Upgrade</Button>} />
      <ResumoDaAssinatura dados={dados} />
      {escolhendoPlano && <ModalDePlanos atual={atual} ativos={dados.assinatura?.funcionariosAtivos ?? 0} solicitado={dados.planoSolicitado} viradaDaFatura={dados.assinatura ? descreverViradaDaFatura(dados.assinatura.validaAte) : null} aoMudar={aoMudar} aoFechar={() => setEscolhendoPlano(false)} />}
    </>
  )
}

/** Assinatura: valores cobrados, até quando vale, usuários do plano e a chave Pix. Só o admin. */
export function Assinatura() {
  const { estado, tentarDeNovo } = useRecursoDoPainel(buscarAssinatura)
  if (estado.situacao === 'pronto') return <AssinaturaPronta dados={estado.dados} aoMudar={() => void tentarDeNovo()} />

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
    </>
  )
}
