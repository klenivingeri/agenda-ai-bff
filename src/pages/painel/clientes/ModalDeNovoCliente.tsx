import { Modal } from '@/components/ui/Modal.tsx'
import { FormularioDoCliente } from './FormularioDoCliente.tsx'

interface ModalDeNovoClienteProps {
  aoFechar: () => void
  /** Busca a lista de novo, depois de cadastrar. */
  aoAlterar: () => Promise<void>
}

/** Cadastro de um cliente novo pela equipe: nome, telefone e e-mail opcional. Fecha ao salvar. */
export function ModalDeNovoCliente({ aoFechar, aoAlterar }: ModalDeNovoClienteProps) {
  const salvar = async () => {
    await aoAlterar()
    aoFechar()
  }
  return (
    <Modal deCima titulo="Novo cliente" aoFechar={aoFechar}>
      <FormularioDoCliente aoSalvar={salvar} />
    </Modal>
  )
}
