import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { Button } from '@/components/ui/Button.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { excluirCliente } from '@/services/clientesService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

interface ModalDeExclusaoDeClienteProps {
  cliente: ClientePainelDto
  aoFechar: () => void
  /** Roda depois de excluir, para fechar tudo e atualizar a lista. */
  aoExcluir: () => Promise<void>
}

function useExcluirCliente(cliente: ClientePainelDto, aoExcluir: () => Promise<void>) {
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()
  return useEnvioDeFormulario(async () => {
    await comSessao(() => excluirCliente(cliente.clienteId))
    mostrar('sucesso', `${cliente.nome} excluído.`)
    await aoExcluir()
  })
}

/** Confirmação da exclusão. Com agendamento ativo o servidor recusa e a mensagem dele aparece aqui. */
export function ModalDeExclusaoDeCliente({ cliente, aoFechar, aoExcluir }: ModalDeExclusaoDeClienteProps) {
  const envio = useExcluirCliente(cliente, aoExcluir)

  return (
    <Modal deCima titulo={`Excluir ${cliente.nome}?`} aoFechar={aoFechar}>
      <form onSubmit={envio.enviar} className="space-y-4">
        <p className="text-sm text-neutro-600">Apaga o nome e o telefone. O histórico dos agendamentos antigos fica, sem o nome. Não dá para desfazer. Quem tem agendamento ativo não pode ser excluído: cancele ou conclua antes.</p>
        <MensagemDeErro mensagem={envio.erro} />
        <div className="flex gap-2">
          <Button variante="secundario" className="flex-1" onClick={aoFechar}>
            Manter
          </Button>
          <Button type="submit" variante="perigo" className="flex-1" carregando={envio.carregando}>
            Excluir cliente
          </Button>
        </div>
      </form>
    </Modal>
  )
}
