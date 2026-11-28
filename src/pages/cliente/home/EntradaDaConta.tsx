import { EntradaComGoogle } from '@/components/EntradaComGoogle.tsx'
import { useConta } from '@/conta/contaContext.ts'
import { loginGoogleDisponivel } from '@/services/googleIdentity.ts'
import { useSite } from '@/site/siteContext.ts'

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome
}

/**
 * Entrada da conta na Home: sem conta, o botão do Google; com conta, só a saudação. Some se o login não está configurado
 * ou se o perfil ainda não chegou. Quando o admin exige login, o vínculo é pedido no fim, na tela de finalizar.
 */
export function EntradaDaConta() {
  const { googleClientId } = useSite().site.integracoes
  const { estado } = useConta()
  if (!loginGoogleDisponivel(googleClientId) || estado.situacao !== 'pronto') return null
  const { conta } = estado.dados
  if (conta) return <p className="text-sm text-neutro-600">Olá, {primeiroNome(conta.nome || conta.email)}.</p>
  return <EntradaComGoogle clientId={googleClientId} />
}
