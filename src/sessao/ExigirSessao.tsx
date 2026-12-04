import { Navigate } from 'react-router-dom'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { Splash } from '@/components/ui/Splash.tsx'
import { PainelLayout } from '@/layouts/PainelLayout.tsx'
import { AceiteDosTermos } from './AceiteDosTermos.tsx'
import { useSessao } from './sessaoContext.ts'

/**
 * Porteiro do painel: sem sessão, manda ao login (guardando o motivo);
 * com sessão, mostra o `PainelLayout`. A segurança de verdade está no BFF: isto é só a experiência.
 */
export function ExigirSessao() {
  const { estado, recarregar } = useSessao()

  if (estado.situacao === 'carregando') return <Splash />
  if (estado.situacao === 'erro') {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
        <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void recarregar()} />
      </div>
    )
  }
  if (estado.situacao === 'anonimo') return <Navigate to="/painel/entrar" replace state={{ motivo: estado.motivo }} />
  if (estado.usuario.aceitePendente) return <AceiteDosTermos />
  return <PainelLayout />
}
