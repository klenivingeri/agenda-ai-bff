import { Badge } from '@/components/ui/Badge.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Secao } from '@/components/ui/Secao.tsx'
import { ROTULO_DO_PAPEL } from '@/lib/papeis.ts'
import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { EstatisticasDoMembro } from './equipe/EstatisticasDoMembro.tsx'
import { FormularioTrocaDeSenha } from './FormularioTrocaDeSenha.tsx'
import { TemaDoPainel } from './TemaDoPainel.tsx'

function CartaoDoUsuario() {
  const usuario = useUsuarioLogado()
  return (
    <Card className="space-y-2">
      <h2 className="text-base font-semibold text-text-default">{usuario.nome}</h2>
      <p className="text-sm text-neutro-500">{usuario.email}</p>
      <Badge variante="marca">{ROTULO_DO_PAPEL[usuario.papel]}</Badge>
    </Card>
  )
}

/** Meu perfil (docs/explore.md, 8.3): dados de quem está logado, os atendimentos dele por dia, semana e mês, e a troca de senha (recolhida, no fim). */
export function PerfilPainel() {
  return (
    <>
      <PageHeader titulo="Meu perfil" />
      <div className="space-y-6">
        <CartaoDoUsuario />
        <Secao titulo="Tema">
          <TemaDoPainel />
        </Secao>
        <EstatisticasDoMembro membroId={null} />
        <Secao titulo="Alterar senha" abertaInicialmente={false}>
          <FormularioTrocaDeSenha />
        </Secao>
      </div>
    </>
  )
}
