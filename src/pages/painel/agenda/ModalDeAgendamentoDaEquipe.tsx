import { Plus } from 'lucide-react'
import type { AgendamentoPainelDto, SitePublicoDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { descreverDia } from '@/lib/dias.ts'
import { buscarSitePublico } from '@/services/siteService.ts'
import { RodapeDoFormulario } from '../servicos/RodapeDoFormulario.tsx'
import { useRecursoDoPainel } from '../useRecursoDoPainel.ts'
import { camposDaEdicao } from './camposDoAgendamentoDaEquipe.ts'
import { PessoaDoAgendamento } from './PessoaDoAgendamento.tsx'
import { useFormularioDeAgendamentoDaEquipe, type FormularioDeAgendamentoDaEquipe, type OrigemDoFormulario } from './useFormularioDeAgendamentoDaEquipe.ts'

interface ModalDeAgendamentoDaEquipeProps {
  /** Dia que a janela abre preenchido, "AAAA-MM-DD"; dá para trocar no formulário. */
  data: string
  aoFechar: () => void
  /** Recarrega a agenda depois de criar ou editar; o modal fecha em seguida. */
  aoCriar: () => Promise<void>
  /** Presente: o mesmo formulário edita este agendamento (de uma pessoa) em vez de criar um novo. */
  edicao?: { agendamento: AgendamentoPainelDto; fuso: string }
}

interface FormularioProps extends ModalDeAgendamentoDaEquipeProps {
  site: SitePublicoDto
}

/** Uma linha por pessoa; a remoção só aparece quando há mais de uma. */
function ListaDePessoas({ formulario, site, editando }: { formulario: FormularioDeAgendamentoDaEquipe; site: SitePublicoDto; editando: boolean }) {
  const { pessoas } = formulario.campos
  return pessoas.map((pessoa, indice) => (
    <PessoaDoAgendamento key={pessoa.chave} indice={indice} pessoa={pessoa} barbeiros={site.barbeiros} categorias={site.categorias} podeRemover={pessoas.length > 1} somenteAgendamento={editando} aoMudar={(parcial) => formulario.mudarPessoa(indice, parcial)} aoRemover={() => formulario.removerPessoa(indice)} />
  ))
}

/** Edição abre com os campos do agendamento; "Agendar" abre só com o dia. */
function origemDoFormulario({ data, edicao }: ModalDeAgendamentoDaEquipeProps, site: SitePublicoDto): OrigemDoFormulario {
  if (!edicao) return { data }
  return { editando: edicao.agendamento.codigo, campos: camposDaEdicao(edicao.agendamento, site.categorias, edicao.fuso) }
}

function BotaoAdicionarPessoa({ aoAdicionar }: { aoAdicionar: () => void }) {
  return (
    <Button variante="secundario" onClick={aoAdicionar} className="w-full">
      <Plus aria-hidden="true" className="h-4 w-4" />
      Pessoa
    </Button>
  )
}

function Formulario({ site, ...props }: FormularioProps) {
  const { edicao, aoFechar, aoCriar } = props
  const origem = origemDoFormulario(props, site)
  const formulario = useFormularioDeAgendamentoDaEquipe(origem, site.barbeiros, async () => {
    await aoCriar()
    aoFechar()
  })

  return (
    <form onSubmit={formulario.envio.enviar} className="space-y-4" noValidate>
      <CampoDeTexto rotulo="Dia" required type="date" value={formulario.campos.data} onChange={(e) => formulario.mudarData(e.target.value)} />
      <ListaDePessoas formulario={formulario} site={site} editando={Boolean(edicao)} />
      {!edicao && <BotaoAdicionarPessoa aoAdicionar={formulario.adicionarPessoa} />}
      <MensagemDeErro mensagem={formulario.envio.erro} />
      <RodapeDoFormulario carregando={formulario.envio.carregando} aoCancelar={aoFechar} />
    </form>
  )
}

/** Agenda uma ou mais pessoas em qualquer dia e horário, já confirmadas. Os barbeiros e o catálogo vêm do site público. */
export function ModalDeAgendamentoDaEquipe(props: ModalDeAgendamentoDaEquipeProps) {
  const { estado, tentarDeNovo } = useRecursoDoPainel(buscarSitePublico)

  return (
    <Modal titulo={props.edicao ? 'Editar agendamento' : `Agendar · ${descreverDia(props.data)}`} aoFechar={props.aoFechar}>
      {estado.situacao === 'carregando' && <Skeleton className="h-48" />}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && <Formulario {...props} site={estado.dados} />}
    </Modal>
  )
}
