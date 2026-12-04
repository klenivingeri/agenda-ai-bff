import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import { IconeWhatsapp } from '@/components/IconeWhatsapp.tsx'
import { FUNCIONARIOS_ILIMITADOS, PLANOS_DA_ASSINATURA, VALORES_PADRAO, mensalidadeEmCentavos } from '../../../shared/assinatura.ts'
import { formatarPreco } from '@/lib/formatacao.ts'
import { BotaoDeLink, CartaoDeVidro, SecaoDaPagina, TituloDaSecao } from './blocos.tsx'
import { DIAS_DE_TESTE } from './contato.ts'

const usuarios = (funcionarios: number): string => {
  if (funcionarios >= FUNCIONARIOS_ILIMITADOS) return `Você + até ${funcionarios} profissionais`
  return funcionarios === 0 ? 'Só você (admin)' : `Você + ${funcionarios} ${funcionarios === 1 ? 'profissional' : 'profissionais'}`
}

function CartaoDePlano({ nome, funcionarios }: { nome: string; funcionarios: number }) {
  const destaque = funcionarios === 1
  return (
    <CartaoDeVidro className={destaque ? 'ring-2 ring-teal-400' : undefined}>
      <h3 className="text-lg font-bold text-white">{nome}</h3>
      <p className="mt-4 text-4xl font-extrabold tracking-tight text-white">
        {formatarPreco(mensalidadeEmCentavos(funcionarios, VALORES_PADRAO) / 100)}
        <span className="text-base font-medium text-neutral-400"> /mês</span>
      </p>
      <p className="mt-4 flex items-center gap-2 text-sm text-neutral-200"><Check aria-hidden="true" className="h-4 w-4 flex-none text-teal-400" />{usuarios(funcionarios)}</p>
      <p className="mt-2 flex items-center gap-2 text-sm text-neutral-200"><Check aria-hidden="true" className="h-4 w-4 flex-none text-teal-400" />Todos os recursos</p>
    </CartaoDeVidro>
  )
}

/** Tabela de planos: os nomes e os valores vêm de `shared/assinatura.ts`, os mesmos que o painel usa. */
export function Planos({ teste }: { teste: string }) {
  return (
    <SecaoDaPagina id="planos">
      <TituloDaSecao centralizado chamada="Planos" titulo="Preço mensal, sem surpresa" texto={`Todos os planos têm todos os recursos. Muda só o tamanho da equipe, e o plano Premium vale para 5 pessoas ou mais.`} />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">{PLANOS_DA_ASSINATURA.map((plano) => <CartaoDePlano key={plano.nome} {...plano} />)}</div>
      <div className="mt-10 flex flex-col items-center gap-4 text-center">
        <p className="text-lg font-semibold text-teal-300">{DIAS_DE_TESTE} dias de teste para você conhecer antes de pagar.</p>
        <BotaoDeLink href={teste} target="_blank" rel="noreferrer"><IconeWhatsapp className="h-5 w-5 fill-current" /> Entrar em contato e pedir o teste</BotaoDeLink>
        <p className="text-sm text-neutral-400">Cancele quando quiser. Veja a <Link to="/reembolso" className="text-teal-300 underline">política de cancelamento e reembolso</Link>.</p>
      </div>
    </SecaoDaPagina>
  )
}
