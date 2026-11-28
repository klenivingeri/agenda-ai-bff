import { CartaoDeVidro, SecaoDaPagina, TituloDaSecao } from './blocos.tsx'
import { PILARES, type ItemComIcone } from './conteudo.ts'

function Pilar({ icone: Icone, titulo, texto }: ItemComIcone) {
  return (
    <CartaoDeVidro className="p-8">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500 text-neutral-950"><Icone aria-hidden="true" className="h-6 w-6" /></span>
      <h3 className="mt-5 text-xl font-bold text-white">{titulo}</h3>
      <p className="mt-2 leading-relaxed text-neutral-300">{texto}</p>
    </CartaoDeVidro>
  )
}

export function Pilares() {
  return (
    <SecaoDaPagina>
      <TituloDaSecao centralizado chamada="Por que o Eniv" titulo="Você perde menos tempo tentando resolver tudo na conversa e foca no que realmente importa" texto="Tudo o que o seu negócio precisa para receber agendamentos, sem virar um trabalho a mais." />
      <div className="mt-12 grid gap-5 md:grid-cols-3">{PILARES.map((pilar) => <Pilar key={pilar.titulo} {...pilar} />)}</div>
    </SecaoDaPagina>
  )
}
