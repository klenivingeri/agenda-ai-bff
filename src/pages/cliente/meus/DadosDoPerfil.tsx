import { BadgeCheck } from 'lucide-react'
import type { PerfilClienteDto } from '../../../../shared/contracts.ts'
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

/** Selo de contato verificado (só o ícone), à direita do título; a margem inferior compensa a barra da marca do PageHeader para alinhar com o texto. */
export function SeloDeContato() {
  return <BadgeCheck role="img" aria-label="Contato verificado" className="mb-3.5 h-7 w-7 text-success"><title>Contato verificado</title></BadgeCheck>
}

/** Dados do cliente no topo de Meus agendamentos: nome, WhatsApp e conta Google. */
export function DadosDoPerfil({ perfil }: { perfil: PerfilClienteDto }) {
  return (
    <Card className="space-y-3">
      <dl className="space-y-2">
        <Linha rotulo="Nome" valor={perfil.nome ?? 'Ainda não informado'} />
        <Linha rotulo="WhatsApp" valor={perfil.telefone ? formatarTelefone(perfil.telefone) : 'Ainda não informado'} />
        {perfil.conta && <Linha rotulo="Conta Google" valor={perfil.conta.email} />}
      </dl>
    </Card>
  )
}
