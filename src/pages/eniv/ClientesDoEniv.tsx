import { useState } from 'react'
import type { ClienteDaVitrineDto } from '../../../shared/contracts.ts'

/** O logo vem do site do próprio negócio; se não carregar, a inicial do nome ocupa o lugar. */
function LogoDoCliente({ cliente }: { cliente: ClienteDaVitrineDto }) {
  const [falhou, definirFalhou] = useState(false)
  if (falhou) return <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-2xl font-extrabold text-teal-300">{cliente.nome.trim().charAt(0).toUpperCase()}</span>
  return <img src={cliente.logo} alt="" width={64} height={64} loading="lazy" onError={() => definirFalhou(true)} className="h-16 w-16 rounded-2xl bg-white/5 object-contain" />
}

function Cliente({ cliente }: { cliente: ClienteDaVitrineDto }) {
  return (
    <li>
      <a href={cliente.endereco} target="_blank" rel="noreferrer" className="flex w-40 flex-col items-center gap-3 rounded-2xl bg-white/[0.04] px-4 py-5 text-center ring-1 ring-white/10 transition hover:bg-white/[0.08] hover:ring-teal-400/50">
        <LogoDoCliente cliente={cliente} />
        <span className="text-sm font-semibold leading-snug text-white">{cliente.nome}</span>
      </a>
    </li>
  )
}

/** Negócios que o dono pôs na vitrine, no painel dele. Sem nenhum, a seção nem aparece. */
export function ClientesDoEniv({ clientes }: { clientes: readonly ClienteDaVitrineDto[] }) {
  if (clientes.length === 0) return null
  return (
    <section aria-labelledby="clientes-titulo" className="px-4 pb-8 sm:pb-12">
      <div className="mx-auto max-w-6xl text-center">
        <h2 id="clientes-titulo" className="text-sm font-semibold uppercase tracking-widest text-neutral-400">Negócios que já usam o Eniv</h2>
        <ul className="mt-8 flex flex-wrap items-stretch justify-center gap-4">{clientes.map((cliente) => <Cliente key={cliente.endereco} cliente={cliente} />)}</ul>
      </div>
    </section>
  )
}
