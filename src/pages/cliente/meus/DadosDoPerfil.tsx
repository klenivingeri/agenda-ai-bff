import { BadgeCheck } from 'lucide-react'
import type { PerfilClienteDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { formatarTelefone } from '@/lib/telefone.ts'

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-neutro-500">{rotulo}</dt>
      <dd className="text-right font-medium text-text-default">{valor}</dd>
    </div>
  )
}

/** Dados do cliente no topo de Meus agendamentos: selo de contato verificado, nome, WhatsApp e conta Google. */
export function DadosDoPerfil({ perfil }: { perfil: PerfilClienteDto }) {
  return (
    <Card className="space-y-3">
      {perfil.contatoConfirmado && (
        <Badge variante="sucesso" className="gap-1"><BadgeCheck aria-hidden="true" className="h-4 w-4" />Contato verificado</Badge>
      )}
      <dl className="space-y-2">
        <Linha rotulo="Nome" valor={perfil.nome ?? 'Ainda não informado'} />
        <Linha rotulo="WhatsApp" valor={perfil.telefone ? formatarTelefone(perfil.telefone) : 'Ainda não informado'} />
        {perfil.conta && <Linha rotulo="Conta Google" valor={perfil.conta.email} />}
      </dl>
      {!perfil.contatoConfirmado && <p className="text-sm text-neutro-500">O selo aparece depois que a barbearia confirmar seu contato pelo WhatsApp.</p>}
    </Card>
  )
}
