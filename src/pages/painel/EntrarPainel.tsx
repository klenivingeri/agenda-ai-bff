import { Navigate, useLocation } from 'react-router-dom'
import { Card } from '@/components/ui/Card.tsx'
import { Splash } from '@/components/ui/Splash.tsx'
import { useSessao } from '@/sessao/sessaoContext.ts'
import { useSite } from '@/site/siteContext.ts'
import { FormularioDeEntrada } from './FormularioDeEntrada.tsx'

/** Depois de entrar, a equipe sempre cai na Agenda (a rota raiz do painel), seja qual for a página que pediu antes. */
const ROTA_DA_AGENDA = '/painel'

function motivoDoRedirecionamento(estadoDaNavegacao: unknown): string | null {
  const motivo = (estadoDaNavegacao as { motivo?: unknown } | null)?.motivo
  return motivo === 'expirada' ? 'Sua sessão expirou. Entre de novo para continuar.' : null
}

/** Login da equipe (docs/explore.md, 8.3). Quem já está logado vai direto para a Agenda. */
export function EntrarPainel() {
  const { estado } = useSessao()
  const { state } = useLocation()
  const { site } = useSite()

  if (estado.situacao === 'carregando') return <Splash />
  if (estado.situacao === 'autenticado') return <Navigate to={ROTA_DA_AGENDA} replace />

  const aviso = motivoDoRedirecionamento(state)
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-4">
      <h1 className="text-center text-2xl font-extrabold tracking-tight text-text-default">{site.nome}</h1>
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-text-default">Entrar no painel</h2>
        {aviso && <p role="status" className="rounded-lg bg-brand-default/10 px-3 py-2 text-sm text-text-default">{aviso}</p>}
        <FormularioDeEntrada />
      </Card>
    </div>
  )
}
