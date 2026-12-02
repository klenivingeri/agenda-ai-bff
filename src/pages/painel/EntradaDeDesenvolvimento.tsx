import { useState, type FormEvent } from 'react'

const ENDERECO_IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/

/** Só com `VITE_LOGIN_DEV=1` no `npm run dev` e abrindo pelo IP da rede (o Google recusa o IP). Em `localhost` o login continua sendo o do Google. */
export const LOGIN_DE_DESENVOLVIMENTO = import.meta.env.DEV && import.meta.env.VITE_LOGIN_DEV === '1' && typeof window !== 'undefined' && ENDERECO_IPV4.test(window.location.hostname)

/** Pede só o e-mail da equipe e o entrega como credencial `dev:email`, que o `npm run api:dev` com `LOGIN_DEV=1` aceita. */
export function EntradaDeDesenvolvimento({ aoReceber }: { aoReceber: (credencial: string) => void }) {
  const [email, definirEmail] = useState('')
  const enviar = (evento: FormEvent): void => {
    evento.preventDefault()
    aoReceber(`dev:${email}`)
  }

  return (
    <form onSubmit={enviar} className="flex w-full max-w-xs flex-col gap-2">
      <label className="text-sm text-neutro-500" htmlFor="email-dev">E-mail da equipe (login de desenvolvimento)</label>
      <input id="email-dev" type="email" required value={email} onChange={(e) => definirEmail(e.target.value)} className="min-h-11 rounded-lg border border-neutro-300 px-3" />
      <button type="submit" className="min-h-11 rounded-lg bg-neutro-900 px-3 text-white">Entrar</button>
    </form>
  )
}
