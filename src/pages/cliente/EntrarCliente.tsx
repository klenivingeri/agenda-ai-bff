import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import { BotaoGoogle } from '@/components/BotaoGoogle.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Spinner } from '@/components/ui/Spinner.tsx'
import { entrarComGoogle } from '@/services/contaService.ts'
import { loginGoogleDisponivel } from '@/services/googleIdentity.ts'
import { useSite } from '@/site/siteContext.ts'

/** Para onde voltar depois de entrar: a tela que pediu o login, ou o perfil. Só caminhos do próprio site. */
function destinoDepoisDeEntrar(estado: unknown): string {
  const de = (estado as { de?: unknown } | null)?.de
  return typeof de === 'string' && de.startsWith('/') && !de.startsWith('//') ? de : '/meus-agendamentos'
}

function useEntrada() {
  const navegar = useNavigate()
  const { state } = useLocation()
  const [erro, definirErro] = useState<string | null>(null)
  const [entrando, definirEntrando] = useState(false)

  const receber = (credencial: string): void => {
    definirErro(null)
    definirEntrando(true)
    entrarComGoogle(credencial)
      .then(() => navegar(destinoDepoisDeEntrar(state), { replace: true }))
      .catch((falha: Error) => {
        definirErro(falha.message)
        definirEntrando(false)
      })
  }

  return { erro, entrando, receber, falhar: definirErro }
}

function CartaoDeEntrada({ clientId }: { clientId: string }) {
  const { erro, entrando, receber, falhar } = useEntrada()

  return (
    <Card className="space-y-4">
      <p className="text-sm text-neutro-600">Com a conta Google, seus agendamentos e o selo de contato verificado funcionam em qualquer aparelho. Agendar sem entrar continua valendo.</p>
      <BotaoGoogle clientId={clientId} aoReceber={receber} aoFalhar={falhar} />
      {entrando && <p role="status" className="flex items-center justify-center gap-2 text-sm text-neutro-500"><Spinner /> Entrando…</p>}
      <MensagemDeErro mensagem={erro} />
    </Card>
  )
}

/** Login do cliente com o Google (docs/explore.md, 2.6). Sem `googleClientId` na barbearia a tela explica que não está disponível. */
export function EntrarCliente() {
  const { googleClientId } = useSite().site.integracoes
  return (
    <>
      <PageHeader titulo="Entrar" />
      <div className="mx-auto max-w-md">
        {loginGoogleDisponivel(googleClientId) ? <CartaoDeEntrada clientId={googleClientId} /> : <EmptyState icone={LogIn} titulo="Entrar indisponível" descricao="O login com Google ainda não foi configurado nesta barbearia. Você pode agendar normalmente." />}
      </div>
    </>
  )
}
