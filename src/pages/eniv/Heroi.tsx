import { ArrowRight } from 'lucide-react'
import { IconeWhatsapp } from '@/components/IconeWhatsapp.tsx'
import { BotaoDeLink } from './blocos.tsx'
import { MaquetePainel } from './maquetes/MaquetePainel.tsx'
import { MaqueteCelular } from './maquetes/MaqueteCelular.tsx'

/** Luzes de fundo: só decoração (aria-hidden), duas manchas desfocadas que dão profundidade ao fundo escuro. */
function LuzesDeFundo() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-40 left-1/2 h-[28rem] w-[44rem] -translate-x-1/2 rounded-full bg-teal-500/20 blur-[120px]" />
      <div className="absolute right-0 top-1/2 h-72 w-72 rounded-full bg-emerald-400/10 blur-[100px]" />
    </div>
  )
}

function Chamada({ orcamento }: { orcamento: string }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="mx-auto w-fit rounded-full bg-white/5 px-4 py-1.5 text-sm font-semibold text-teal-300 ring-1 ring-white/10">Agendamento online para qualquer serviço</p>
      <h1 className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-6xl">
        A agenda do seu negócio, <span className="bg-gradient-to-r from-teal-400 to-emerald-300 bg-clip-text text-transparent">simples, fácil e segura</span>
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-neutral-300 sm:text-xl">
        Seus clientes marcam o horário sozinhos, a qualquer hora. Você acompanha tudo num painel de controle completo, sem papel, sem planilha e sem complicação.
      </p>
      <p className="mx-auto mt-4 max-w-2xl text-lg font-semibold text-white sm:text-xl">
        Com o Eniv você é dono: <span className="text-teal-300">o nome do seu negócio é o nome do seu site</span>, e isso deixa tudo mais profissional.
      </p>
      <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <BotaoDeLink href={orcamento} target="_blank" rel="noreferrer"><IconeWhatsapp className="h-5 w-5 fill-current" /> Pedir orçamento</BotaoDeLink>
        <BotaoDeLink href="#como-funciona" variante="secundario">Ver como funciona <ArrowRight aria-hidden="true" className="h-5 w-5" /></BotaoDeLink>
      </div>
    </div>
  )
}

/** Painel grande atrás e o celular na frente, parte sobre a outra: no celular de verdade só o aparelho aparece. */
function Vitrine() {
  return (
    <div className="relative mx-auto mt-16 w-full max-w-4xl">
      <MaquetePainel className="hidden sm:block" />
      <div className="flex justify-center sm:absolute sm:-bottom-16 sm:-left-6 sm:block">
        <MaqueteCelular tela="servicos" className="sm:-rotate-3" />
      </div>
    </div>
  )
}

export function Heroi({ orcamento }: { orcamento: string }) {
  return (
    <section id="topo" className="relative isolate px-4 pb-24 pt-16 sm:pb-32 sm:pt-24">
      <LuzesDeFundo />
      <Chamada orcamento={orcamento} />
      <Vitrine />
    </section>
  )
}
