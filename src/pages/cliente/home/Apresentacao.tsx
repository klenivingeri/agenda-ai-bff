import type { ReactNode } from 'react'
import { ChevronDown, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'

interface ApresentacaoProps {
  nome: string
  subtitulo: string
  /** Funcionamento de hoje já descrito, ex.: "Hoje: 09:00 às 19:00". */
  funcionamentoDeHoje: string
  aoAgendar: () => void
  /** Entrada da conta (botão de login ou saudação), logo abaixo do botão Agendar. */
  conta?: ReactNode
}

/**
 * Abertura da Home: logo, nome em destaque, horário de hoje logo abaixo, subtítulo (só se for diferente do nome) e o botão que desce até os serviços.
 */
export function Apresentacao({ nome, subtitulo, funcionamentoDeHoje, aoAgendar, conta }: ApresentacaoProps) {
  return (
    <section className="flex flex-col items-center gap-3 py-6 text-center lg:py-10">
      <img src="/api/site/marca/icon-512.png" alt="" className="h-48 w-48 rounded-3xl lg:h-60 lg:w-60" />
      <h1 className="text-3xl font-extrabold tracking-tight text-text-default lg:text-4xl">{nome}</h1>
      <p className="flex items-center gap-1.5 text-sm font-medium text-text-default">
        <Clock aria-hidden="true" className="h-4 w-4" />
        {funcionamentoDeHoje}
      </p>
      {subtitulo && subtitulo !== nome && <p className="max-w-md text-neutro-500">{subtitulo}</p>}
      <Button onClick={aoAgendar}>
        Agendar
        <ChevronDown aria-hidden="true" className="h-4 w-4" />
      </Button>
      {conta}
    </section>
  )
}
