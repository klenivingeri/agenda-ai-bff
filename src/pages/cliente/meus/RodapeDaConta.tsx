import { Link, useNavigate } from 'react-router-dom'
import { ConviteDeInstalacao } from '@/components/ConviteDeInstalacao.tsx'
import { Button, classesDoBotao } from '@/components/ui/Button.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useConta } from '@/conta/contaContext.ts'
import { sairDaConta } from '@/services/contaService.ts'
import { loginGoogleDisponivel } from '@/services/googleIdentity.ts'
import { useSite } from '@/site/siteContext.ts'

/** Só o botão "Entrar com Google", no topo de Meus agendamentos. Some se o login não está configurado. */
export function BotaoEntrar({ semConta }: { semConta: boolean }) {
  const { googleClientId } = useSite().site.integracoes
  if (!semConta || !loginGoogleDisponivel(googleClientId)) return null
  return (
    <div className="mx-auto mb-4 max-w-xl">
      <Link to="/entrar" state={{ de: '/meus-agendamentos' }} className={classesDoBotao('primario', 'normal', 'w-full')}>Entrar com Google</Link>
    </div>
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

/** Fim de Meus agendamentos: sair da conta Google (se houver) e convite de instalação. */
export function RodapeDaConta({ temConta }: { temConta: boolean }) {
  return (
    <>
      {temConta && <Saida />}
      <ConviteDeInstalacao />
    </>
  )
}
