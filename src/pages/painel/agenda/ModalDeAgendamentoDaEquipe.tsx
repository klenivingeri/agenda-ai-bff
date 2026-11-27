import { Plus } from 'lucide-react'
import type { SitePublicoDto } from '../../../../shared/contracts.ts'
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
import { PessoaDoAgendamento } from './PessoaDoAgendamento.tsx'
import { useFormularioDeAgendamentoDaEquipe, type FormularioDeAgendamentoDaEquipe } from './useFormularioDeAgendamentoDaEquipe.ts'

interface ModalDeAgendamentoDaEquipeProps {
  /** Dia que a janela abre preenchido, "AAAA-MM-DD"; dá para trocar no formulário. */
  data: string
  aoFechar: () => void
  /** Recarrega a agenda depois de criar; o modal fecha em seguida. */
  aoCriar: () => Promise<void>
}

interface FormularioProps extends ModalDeAgendamentoDaEquipeProps {
  site: SitePublicoDto
}

/** Uma linha por pessoa; a remoção só aparece quando há mais de uma. */
function ListaDePessoas({ formulario, site }: { formulario: FormularioDeAgendamentoDaEquipe; site: SitePublicoDto }) {
  const { pessoas } = formulario.campos
  return pessoas.map((pessoa, indice) => (
    <PessoaDoAgendamento key={pessoa.chave} indice={indice} pessoa={pessoa} barbeiros={site.barbeiros} categorias={site.categorias} podeRemover={pessoas.length > 1} aoMudar={(parcial) => formulario.mudarPessoa(indice, parcial)} aoRemover={() => formulario.removerPessoa(indice)} />
  ))
}

function Formulario({ data, site, aoFechar, aoCriar }: FormularioProps) {
  const formulario = useFormularioDeAgendamentoDaEquipe(data, site.barbeiros, async () => {
    await aoCriar()
    aoFechar()
  })

  return (
    <form onSubmit={formulario.envio.enviar} className="space-y-4" noValidate>
      <CampoDeTexto rotulo="Dia" required type="date" value={formulario.campos.data} onChange={(e) => formulario.mudarData(e.target.value)} />
      <ListaDePessoas formulario={formulario} site={site} />
      <Button variante="secundario" onClick={formulario.adicionarPessoa} className="w-full">
        <Plus aria-hidden="true" className="h-4 w-4" />
        Pessoa
      </Button>
      <MensagemDeErro mensagem={formulario.envio.erro} />
      <RodapeDoFormulario carregando={formulario.envio.carregando} aoCancelar={aoFechar} />
    </form>
  )
}

/** Agenda uma ou mais pessoas em qualquer dia e horário, já confirmadas. Os barbeiros e o catálogo vêm do site público. */
export function ModalDeAgendamentoDaEquipe(props: ModalDeAgendamentoDaEquipeProps) {
  const { estado, tentarDeNovo } = useRecursoDoPainel(buscarSitePublico)

  return (
    <Modal titulo={`Agendar · ${descreverDia(props.data)}`} aoFechar={props.aoFechar}>
      {estado.situacao === 'carregando' && <Skeleton className="h-48" />}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && <Formulario {...props} site={estado.dados} />}
    </Modal>
  )
}
