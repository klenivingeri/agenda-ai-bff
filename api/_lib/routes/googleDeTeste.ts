import type { VerificadorGoogle } from '../services/googleVerificador.ts'

/** Google falso dos testes: a credencial é o próprio e-mail da conta, e o `sub` deriva dele. */
export const verificarGoogleDeTeste: VerificadorGoogle = async (credencial) => {
  const email = credencial.trim().toLowerCase()
  return { email, nome: email, sub: `sub-${email}` }
}
