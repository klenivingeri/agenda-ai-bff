import type { CategoriaAdminDto, ServicoAdminDto } from '../../../../shared/contracts.ts'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { CamposBasicosDoServico } from './CamposBasicosDoServico.tsx'
import { EditorDePerguntas } from './EditorDePerguntas.tsx'
import { RodapeDoFormulario } from './RodapeDoFormulario.tsx'
import { useFormularioDeServico } from './useFormularioDeServico.ts'

interface ModalDeServicoProps {
  /** `null` cria um serviço novo. */
  servico: ServicoAdminDto | null
  categorias: readonly CategoriaAdminDto[]
  aoFechar: () => void
  aoConcluir: () => Promise<void>
}

/** Cria ou edita um serviço, com o questionário que ajusta duração e preço. */
export function ModalDeServico({ servico, categorias, aoFechar, aoConcluir }: ModalDeServicoProps) {
  const { campos, mudar, envio } = useFormularioDeServico(servico, categorias[0]?.id ?? '', aoConcluir)

  return (
    <Modal deCima titulo={servico ? 'Editar serviço' : 'Novo serviço'} aoFechar={aoFechar}>
      <form onSubmit={envio.enviar} className="space-y-4" noValidate>
        <CamposBasicosDoServico campos={campos} categorias={categorias} aoMudar={mudar} />
        <EditorDePerguntas perguntas={campos.perguntas} aoMudar={(perguntas) => mudar({ perguntas })} />
        <Interruptor rotulo="Serviço ativo (aparece no site)" descricao="Desligado, o cliente não vê nem agenda este serviço. Agendamentos já feitos continuam." marcado={campos.ativo} aoMudar={(ativo) => mudar({ ativo })} />
        <MensagemDeErro mensagem={envio.erro} />
        <RodapeDoFormulario carregando={envio.carregando} aoCancelar={aoFechar} />
      </form>
    </Modal>
  )
}
