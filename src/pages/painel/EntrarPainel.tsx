import { Navigate, useLocation } from 'react-router-dom'
import { Card } from '@/components/ui/Card.tsx'
import { Splash } from '@/components/ui/Splash.tsx'
import { AvisoLegal } from '@/legal/LinksLegais.tsx'
import { useSessao } from '@/sessao/sessaoContext.ts'
import { useSite } from '@/site/siteContext.ts'
import { EntradaDaEquipe } from './EntradaDaEquipe.tsx'

/** Depois de entrar, a equipe sempre cai na Agenda (a rota raiz do painel), seja qual for a página que pediu antes. */
const ROTA_DA_AGENDA = '/painel'

function motivoDoRedirecionamento(estadoDaNavegacao: unknown): string | null {
  const motivo = (estadoDaNavegacao as { motivo?: unknown } | null)?.motivo
  return motivo === 'expirada' ? 'Sua sessão expirou. Entre de novo para continuar.' : null
}

/** Logo e nome da barbearia, o aviso (se houver) e o botão do Google, no mesmo cartão. */
function CartaoDeEntrada({ aviso }: { aviso: string | null }) {
  const { site } = useSite()
  return (
    <Card className="flex flex-col items-center gap-4 py-8 text-center">
      <img src="/api/site/marca/icon-192.png" alt="" width={80} height={80} className="h-20 w-20 rounded-2xl" />
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-text-default">{site.nome}</h1>
        <h2 className="text-sm text-neutro-500">Entrar no painel</h2>
      </div>
      {aviso && <p role="status" className="rounded-lg bg-brand-default/10 px-3 py-2 text-sm text-text-default">{aviso}</p>}
      <EntradaDaEquipe />
      <AvisoLegal />
    </Card>
  )
}

/** Login da equipe (docs/explore.md, 8.3). Quem já está logado vai direto para a Agenda. */
export function EntrarPainel() {
  const { estado } = useSessao()
  const { state } = useLocation()

  if (estado.situacao === 'carregando') return <Splash />
  if (estado.situacao === 'autenticado') return <Navigate to={ROTA_DA_AGENDA} replace />

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <CartaoDeEntrada aviso={motivoDoRedirecionamento(state)} />
    </div>
  )
}
