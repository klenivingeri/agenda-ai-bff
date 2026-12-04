import { Check, ShieldCheck } from 'lucide-react'
import { IconeWhatsapp } from '@/components/IconeWhatsapp.tsx'
import { BotaoDeLink, CartaoDeVidro, SecaoDaPagina, TituloDaSecao } from './blocos.tsx'
import { MarcaDoEniv } from './Cabecalho.tsx'
import { EMPRESA, dadoPublicavel } from '@/legal/dadosDaEmpresa.ts'
import { LinksLegais } from '@/legal/LinksLegais.tsx'
import { FATOS_DE_SEGURANCA, RECURSOS, type ItemComIcone } from './conteudo.ts'

function Recurso({ icone: Icone, titulo, texto }: ItemComIcone) {
  return (
    <CartaoDeVidro className="p-6">
      <Icone aria-hidden="true" className="h-7 w-7 text-teal-400" />
      <h3 className="mt-4 text-lg font-bold text-white">{titulo}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-neutral-300">{texto}</p>
    </CartaoDeVidro>
  )
}

export function MaisRecursos() {
  return (
    <SecaoDaPagina id="recursos">
      <TituloDaSecao centralizado chamada="E muito mais" titulo="Tudo num lugar só" texto="Os recursos que um negócio de atendimento usa no dia a dia, já prontos." />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{RECURSOS.map((recurso) => <Recurso key={recurso.titulo} {...recurso} />)}</div>
    </SecaoDaPagina>
  )
}

export function Seguranca() {
  return (
    <SecaoDaPagina id="seguranca">
      <CartaoDeVidro className="grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-[auto_1fr]">
        <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-teal-500/15 text-teal-400"><ShieldCheck aria-hidden="true" className="h-12 w-12" /></span>
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white">Segurança de verdade, sem você precisar entender de tecnologia</h2>
          <ul className="mt-6 space-y-3">
            {FATOS_DE_SEGURANCA.map((fato) => (
              <li key={fato} className="flex items-start gap-3 text-neutral-200"><Check aria-hidden="true" className="mt-1 h-5 w-5 flex-none text-teal-400" />{fato}</li>
            ))}
          </ul>
        </div>
      </CartaoDeVidro>
    </SecaoDaPagina>
  )
}

export function ChamadaFinal({ teste }: { teste: string }) {
  return (
    <SecaoDaPagina>
      <div className="rounded-3xl bg-gradient-to-br from-teal-500 to-emerald-400 px-6 py-14 text-center text-neutral-950 sm:py-20">
        <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">Pronto para organizar a agenda do seu negócio?</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg font-medium">Fale com a gente pelo WhatsApp e peça os 45 dias de teste, sem compromisso.</p>
        <BotaoDeLink href={teste} target="_blank" rel="noreferrer" variante="secundario" className="mt-8 bg-neutral-950 text-white ring-0 hover:bg-neutral-800">
          <IconeWhatsapp className="h-5 w-5 fill-current" /> Solicitar 45 dias de teste
        </BotaoDeLink>
      </div>
    </SecaoDaPagina>
  )
}

/** Nome do responsável e e-mail (o CPF ou CNPJ fica só nos documentos); um dado ainda não cadastrado em `dadosDaEmpresa.ts` simplesmente não aparece. */
function DadosDaEmpresa() {
  const dados = [dadoPublicavel(EMPRESA.responsavel), dadoPublicavel(EMPRESA.email)].filter(Boolean)
  return <p>© {new Date().getFullYear()} {dados.length > 0 ? dados.join(' · ') : 'Eniv'}</p>
}

export function Rodape() {
  return (
    <footer className="border-t border-white/10 px-4 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 text-sm text-neutral-300 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3">
          <MarcaDoEniv className="h-8" />
          <p>Agenda online para o seu negócio.</p>
        </div>
        <div className="space-y-3 sm:text-right">
          <LinksLegais itens={['privacidade', 'termos', 'reembolso']} className="sm:justify-end" />
          <DadosDaEmpresa />
        </div>
      </div>
    </footer>
  )
}
