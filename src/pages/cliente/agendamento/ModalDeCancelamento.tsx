import { Button } from '@/components/ui/Button.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { useEnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'

interface ModalDeCancelamentoProps {
  aoConfirmar: () => Promise<void>
  aoFechar: () => void
}

/** Confirmação do cancelamento: é inteiro (todas as pessoas) e não dá para desfazer. */
export function ModalDeCancelamento({ aoConfirmar, aoFechar }: ModalDeCancelamentoProps) {
  const { enviar, carregando, erro } = useEnvioDeFormulario(aoConfirmar)

  return (
    <Modal titulo="Cancelar agendamento?" aoFechar={aoFechar}>
      <form onSubmit={enviar} className="space-y-4">
        <p className="text-sm text-neutro-600">O horário será liberado para outras pessoas. Para voltar, será preciso agendar de novo.</p>
        <MensagemDeErro mensagem={erro} />
        <div className="flex gap-2">
          <Button variante="secundario" className="flex-1" onClick={aoFechar}>Manter</Button>
          <Button type="submit" variante="perigo" className="flex-1" carregando={carregando}>Cancelar agendamento</Button>
        </div>
      </form>
    </Modal>
  )
}
