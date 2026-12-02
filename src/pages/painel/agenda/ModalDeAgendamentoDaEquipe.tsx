import { Plus } from 'lucide-react'
import type { AgendamentoPainelDto, SitePublicoDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { useSite } from '@/site/siteContext.ts'
import { RodapeDoFormulario } from '../servicos/RodapeDoFormulario.tsx'
import { camposDaEdicao } from './camposDoAgendamentoDaEquipe.ts'
import { horaMaisProxima, horasDoDia } from './horasDoAgendamento.ts'
import { PessoaDoAgendamento } from './PessoaDoAgendamento.tsx'
import { useFormularioDeAgendamentoDaEquipe, type FormularioDeAgendamentoDaEquipe, type OrigemDoFormulario } from './useFormularioDeAgendamentoDaEquipe.ts'

interface ModalDeAgendamentoDaEquipeProps {
  /** Dia que a janela abre preenchido, "AAAA-MM-DD"; dá para trocar no formulário. */
  data: string
  /** Horário "HH:mm" que o select já traz escolhido (clique na grade); sem ele o select pede para escolher. */
  hora?: string
  aoFechar: () => void
  /** Recarrega a agenda depois de criar ou editar; o modal fecha em seguida. */
  aoCriar: () => Promise<void>
  /** Presente: o mesmo formulário edita este agendamento (de uma pessoa) em vez de criar um novo. */
  edicao?: { agendamento: AgendamentoPainelDto; fuso: string }
}

interface FormularioProps extends ModalDeAgendamentoDaEquipeProps {
  site: SitePublicoDto
}

/** Uma linha por pessoa; a remoção só aparece quando há mais de uma. O dia (um só) fica na primeira; o horário segue o expediente do barbeiro. */
function ListaDePessoas({ formulario, site, editando }: { formulario: FormularioDeAgendamentoDaEquipe; site: SitePublicoDto; editando: boolean }) {
  const { pessoas, data } = formulario.campos
  const { grade, funcionamento, clienteEscolheBarbeiro } = site.configuracao
  return pessoas.map((pessoa, indice) => (
    <PessoaDoAgendamento key={pessoa.chave} indice={indice} pessoa={pessoa} mostrarBarbeiro={clienteEscolheBarbeiro && site.barbeiros.length > 1} barbeiros={site.barbeiros} categorias={site.categorias} horas={horasDoDia({ barbeiro: site.barbeiros.find((b) => b.id === pessoa.barbeiroId), funcionamento, data, grade, atual: pessoa.hora })} dia={indice === 0 ? { valor: data, aoMudar: formulario.mudarData } : undefined} podeRemover={pessoas.length > 1} somenteAgendamento={editando} aoMudar={(parcial) => formulario.mudarPessoa(indice, parcial)} aoRemover={() => formulario.removerPessoa(indice)} />
  ))
}

/** Edição abre com os campos do agendamento; "Agendar" abre só com o dia. */
function origemDoFormulario({ data, hora, edicao }: ModalDeAgendamentoDaEquipeProps, site: SitePublicoDto): OrigemDoFormulario {
  if (!edicao) return { data, hora: hora && horaMaisProxima(horasDoDia({ barbeiro: site.barbeiros[0], funcionamento: site.configuracao.funcionamento, data, grade: site.configuracao.grade, atual: '' }), hora) }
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
      <ListaDePessoas formulario={formulario} site={site} editando={Boolean(edicao)} />
      {!edicao && <BotaoAdicionarPessoa aoAdicionar={formulario.adicionarPessoa} />}
      <MensagemDeErro mensagem={formulario.envio.erro} />
      <RodapeDoFormulario carregando={formulario.envio.carregando} aoCancelar={aoFechar} />
    </form>
  )
}

/**
 * Agenda uma ou mais pessoas em qualquer dia e horário, já confirmadas. Os barbeiros e o catálogo vêm do site
 * público que o painel já carregou ao entrar (e guardou no navegador): abrir o modal não busca nada de novo.
 */
export function ModalDeAgendamentoDaEquipe(props: ModalDeAgendamentoDaEquipeProps) {
  const { site } = useSite()

  return (
    <Modal deCima titulo={props.edicao ? 'Editar agendamento' : 'Agendar'} aoFechar={props.aoFechar}>
      <Formulario {...props} site={site} />
    </Modal>
  )
}
