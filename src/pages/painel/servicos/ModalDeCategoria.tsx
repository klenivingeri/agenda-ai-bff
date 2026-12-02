import { LIMITES_CATALOGO, type CategoriaAdminDto } from '../../../../shared/contracts.ts'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { RodapeDoFormulario } from './RodapeDoFormulario.tsx'
import { useFormularioDeCategoria } from './useFormularioDeCategoria.ts'

interface ModalDeCategoriaProps {
  /** `null` cria uma categoria nova. */
  categoria: CategoriaAdminDto | null
  aoFechar: () => void
  aoConcluir: () => Promise<void>
}

/** Cria ou edita uma categoria: nome, subcategorias e se aparece no site. */
export function ModalDeCategoria({ categoria, aoFechar, aoConcluir }: ModalDeCategoriaProps) {
  const { campos, mudar, envio } = useFormularioDeCategoria(categoria, aoConcluir)

  return (
    <Modal deCima titulo={categoria ? 'Editar categoria' : 'Nova categoria'} aoFechar={aoFechar}>
      <form onSubmit={envio.enviar} className="space-y-4" noValidate>
        <CampoDeTexto rotulo="Nome" required maxLength={LIMITES_CATALOGO.nomeCategoria} value={campos.nome} onChange={(e) => mudar({ nome: e.target.value })} />
        <CampoDeTexto rotulo="Subcategorias" dica="Separe por vírgula (ex.: Social, Degradê)." value={campos.subcategorias} onChange={(e) => mudar({ subcategorias: e.target.value })} />
        <Interruptor rotulo="Categoria ativa (aparece no site)" descricao="Desligada, a categoria e seus serviços ficam ocultos para o cliente." marcado={campos.ativa} aoMudar={(ativa) => mudar({ ativa })} />
        <MensagemDeErro mensagem={envio.erro} />
        <RodapeDoFormulario carregando={envio.carregando} aoCancelar={aoFechar} />
      </form>
    </Modal>
  )
}
