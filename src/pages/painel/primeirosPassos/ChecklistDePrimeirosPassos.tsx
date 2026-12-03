import { useEffect } from 'react'
import { Check, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card.tsx'
import { buscarCatalogoAdmin } from '@/services/catalogoService.ts'
import { buscarConfiguracaoAdmin } from '@/services/configuracaoService.ts'
import { buscarEquipe } from '@/services/equipeService.ts'
import { useRecursoDoPainel } from '../useRecursoDoPainel.ts'
import { passosDePrimeiroUso, type DadosDoChecklist, type PassoDePrimeiroUso } from './passosDePrimeiroUso.ts'

/** Função de módulo: o hook precisa de identidade estável para não buscar de novo a cada renderização. */
async function buscarDadosDoChecklist(): Promise<DadosDoChecklist> {
  const [catalogo, equipe, configuracao] = await Promise.all([buscarCatalogoAdmin(), buscarEquipe(), buscarConfiguracaoAdmin()])
  return { catalogo, equipe, configuracao }
}

function ItemDoPasso({ passo }: { passo: PassoDePrimeiroUso }) {
  const Icone = passo.feito ? Check : Circle
  return (
    <li className="flex items-center gap-3 text-sm">
      <Icone aria-hidden="true" className={passo.feito ? 'h-5 w-5 text-success' : 'h-5 w-5 text-neutro-400'} />
      {passo.feito ? <span className="text-neutro-500 line-through">{passo.rotulo}</span> : <Link to={passo.rota} className="font-medium text-brand-default underline-offset-2 hover:underline">{passo.rotulo}</Link>}
    </li>
  )
}

/** Tudo pronto, visto nesta abertura do painel: voltar à Agenda não confere (3 leituras) o que já se sabe completo. */
let tudoPronto = false

/**
 * Cartão de primeiros passos (docs/explore.md, 8.6): só o admin o vê, e some quando tudo está pronto.
 * Não é crítico, então enquanto carrega ou se falhar a tela segue sem o cartão.
 */
export function ChecklistDePrimeirosPassos() {
  return tudoPronto ? null : <CartaoDePrimeirosPassos />
}

function CartaoDePrimeirosPassos() {
  const { estado } = useRecursoDoPainel(buscarDadosDoChecklist)
  const passos = estado.situacao === 'pronto' ? passosDePrimeiroUso(estado.dados) : []
  const completo = passos.length > 0 && passos.every((passo) => passo.feito)
  useEffect(() => {
    if (completo) tudoPronto = true
  }, [completo])
  if (passos.length === 0 || completo) return null
  const feitos = passos.filter((passo) => passo.feito).length

  return (
    <Card className="space-y-3">
      <h2 className="text-base font-semibold text-text-default">Primeiros passos ({feitos} de {passos.length})</h2>
      <ul className="space-y-2">
        {passos.map((passo) => (
          <ItemDoPasso key={passo.id} passo={passo} />
        ))}
      </ul>
    </Card>
  )
}
