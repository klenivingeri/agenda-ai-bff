import { loginObrigatorioParaAgendar } from '@/lib/loginParaAgendar.ts'
import { useSite } from '@/site/siteContext.ts'
import { useConta } from './contaContext.ts'

/**
 * ID do cliente Google quando o agendamento ainda precisa do vínculo com a conta (o admin exige login e o cliente não entrou),
 * ou `null` quando pode confirmar. Com o perfil carregando ou com erro não trava: o servidor é quem decide (401 `LOGIN_OBRIGATORIO`).
 */
export function useVinculoNecessario(): string | null {
  const { site } = useSite()
  const { estado } = useConta()
  if (!loginObrigatorioParaAgendar(site)) return null
  const semConta = estado.situacao === 'pronto' && estado.dados.conta === null
  return semConta ? site.integracoes.googleClientId : null
}
