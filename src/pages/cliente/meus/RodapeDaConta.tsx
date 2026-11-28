import { Link, useNavigate } from 'react-router-dom'
import { ConviteDeInstalacao } from '@/components/ConviteDeInstalacao.tsx'
import { Button, classesDoBotao } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useConta } from '@/conta/contaContext.ts'
import { sairDaConta } from '@/services/contaService.ts'
import { loginGoogleDisponivel } from '@/services/googleIdentity.ts'
import { useSite } from '@/site/siteContext.ts'

function ConviteParaEntrar() {
  const { googleClientId } = useSite().site.integracoes
  if (!loginGoogleDisponivel(googleClientId)) return null
  return (
    <Card className="space-y-3 bg-brand-default/10 ring-brand-default/30">
      <p className="text-sm text-text-default">Entre com o Google para guardar seus agendamentos e o selo de contato verificado, e usar em qualquer aparelho.</p>
      <Link to="/entrar" state={{ de: '/meus-agendamentos' }} className={classesDoBotao('primario', 'normal', 'w-full')}>Entrar com Google</Link>
    </Card>
  )
}

function Saida() {
  const { mostrar } = useToast()
  const navegar = useNavigate()
  const { recarregar } = useConta()
  const sair = async (): Promise<void> => {
    await sairDaConta()
    await recarregar()
    mostrar('sucesso', 'Você saiu da conta.')
    navegar('/', { replace: true })
  }
  return <Button variante="secundario" className="w-full" onClick={() => void sair()}>Sair da conta</Button>
}

/** Fim de Meus agendamentos: sair da conta Google (ou convite para entrar) e convite de instalação. */
export function RodapeDaConta({ temConta }: { temConta: boolean }) {
  return (
    <>
      {temConta ? <Saida /> : <ConviteParaEntrar />}
      <ConviteDeInstalacao />
    </>
  )
}
