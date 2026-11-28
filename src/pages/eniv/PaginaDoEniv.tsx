import { useEffect } from 'react'
import type { PaginaDoEnivDto } from '../../../shared/contracts.ts'
import { Cabecalho } from './Cabecalho.tsx'
import { ClientesDoEniv } from './ClientesDoEniv.tsx'
import { ChamadaFinal, MaisRecursos, Rodape, Seguranca } from './FimDaPagina.tsx'
import { Heroi } from './Heroi.tsx'
import { Pilares } from './Pilares.tsx'
import { ComoFunciona, PainelDeControle } from './Produto.tsx'
import { linkDoOrcamento } from './contato.ts'
import { usePaginaDoEniv } from './usePaginaDoEniv.ts'

const TITULO_DA_PAGINA = 'Eniv | Agendamento online para o seu negócio'

function Secoes({ orcamento, clientes }: { orcamento: string; clientes: PaginaDoEnivDto['clientes'] }) {
  return (
    <main>
      <Heroi orcamento={orcamento} />
      <ClientesDoEniv clientes={clientes} />
      <Pilares />
      <ComoFunciona />
      <PainelDeControle />
      <MaisRecursos />
      <Seguranca />
      <ChamadaFinal orcamento={orcamento} />
    </main>
  )
}

/**
 * Página de apresentação do Eniv (a empresa), aberta no endereço raiz. Fica fora do `SiteProvider`: não é de nenhum negócio.
 * O fundo escuro é fixo, não segue o tema do aparelho.
 */
export default function PaginaDoEniv() {
  const { whatsapp, clientes } = usePaginaDoEniv()
  const orcamento = linkDoOrcamento(whatsapp)
  useEffect(() => {
    document.title = TITULO_DA_PAGINA
  }, [])

  return (
    <div className="min-h-dvh scroll-smooth bg-neutral-950 text-neutral-100">
      <Cabecalho orcamento={orcamento} />
      <Secoes orcamento={orcamento} clientes={clientes} />
      <Rodape />
    </div>
  )
}
