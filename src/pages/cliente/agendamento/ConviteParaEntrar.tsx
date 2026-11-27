import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card.tsx'
import { classesDoBotao } from '@/components/ui/Button.tsx'
import { useRecurso } from '@/hooks/useRecurso.ts'
import { buscarPerfil } from '@/services/contaService.ts'
import { loginGoogleDisponivel } from '@/services/googleIdentity.ts'
import { useSite } from '@/site/siteContext.ts'

/**
 * Convite depois de agendar: quem ainda não entrou com o Google pode guardar o histórico e o selo para outros aparelhos.
 * Some sozinho se o login não está configurado, se já há conta ou se o perfil não carregou (convite não vale um erro na tela).
 */
export function ConviteParaEntrar() {
  const { estado } = useRecurso(buscarPerfil)
  const { googleClientId } = useSite().site.integracoes
  const semConta = estado.situacao === 'pronto' && estado.dados.conta === null
  if (!loginGoogleDisponivel(googleClientId) || !semConta) return null

  return (
    <Card className="space-y-3">
      <p className="text-sm text-text-default">Quer ver este agendamento em qualquer aparelho? Entre com o Google e guarde seu histórico.</p>
      <Link to="/entrar" state={{ de: '/meus-agendamentos' }} className={classesDoBotao('secundario', 'normal', 'w-full')}>Entrar com Google</Link>
    </Card>
  )
}
