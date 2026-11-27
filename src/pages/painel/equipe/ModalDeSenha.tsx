import { useState } from 'react'
import type { MembroAdminDto } from '../../../../shared/contracts.ts'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { redefinirSenhaDoMembro } from '@/services/equipeService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'
import { RodapeDoFormulario } from '../servicos/RodapeDoFormulario.tsx'
import { lerSenhaDigitada } from './camposDoMembro.ts'

interface ModalDeSenhaProps {
  membro: MembroAdminDto
  aoFechar: () => void
}

/** O admin define uma senha nova para quem esqueceu a dele; a pessoa troca depois no Perfil. */
export function ModalDeSenha({ membro, aoFechar }: ModalDeSenhaProps) {
  const [senha, definirSenha] = useState('')
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()
  const envio = useEnvioDeFormulario(async () => {
    const novaSenha = lerSenhaDigitada(senha)
    await comSessao(() => redefinirSenhaDoMembro(membro.id, { novaSenha }))
    mostrar('sucesso', `Senha de ${membro.nome} redefinida.`)
    aoFechar()
  })

  return (
    <Modal titulo={`Nova senha de ${membro.nome}`} aoFechar={aoFechar}>
      <form onSubmit={envio.enviar} className="space-y-4" noValidate>
        <CampoDeTexto rotulo="Nova senha" type="text" autoComplete="off" required dica="Ao menos 8 caracteres. Passe a senha para a pessoa por um canal seguro." value={senha} onChange={(e) => definirSenha(e.target.value)} />
        <MensagemDeErro mensagem={envio.erro} />
        <RodapeDoFormulario carregando={envio.carregando} aoCancelar={aoFechar} />
      </form>
    </Modal>
  )
}
