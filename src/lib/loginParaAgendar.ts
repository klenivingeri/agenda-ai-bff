import type { SitePublicoDto } from '../../shared/contracts.ts'
import { loginGoogleDisponivel } from '@/services/googleIdentity.ts'

/**
 * O admin decide se agendar exige entrar com o Google (`exigeLoginParaAgendar`), mas só vale com o login configurado:
 * sem `googleClientId` ninguém entraria, e o servidor também ignora a exigência nesse caso.
 */
export function loginObrigatorioParaAgendar(site: Pick<SitePublicoDto, 'configuracao' | 'integracoes'>): boolean {
  return site.configuracao.exigeLoginParaAgendar && loginGoogleDisponivel(site.integracoes.googleClientId)
}
