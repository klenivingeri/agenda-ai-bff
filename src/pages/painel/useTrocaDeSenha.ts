import { useState } from 'react'
import { SENHA_MINIMA } from '../../../shared/contracts.ts'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { ErroDeApi } from '@/services/apiClient.ts'
import { trocarSenhaDoPainel } from '@/services/autenticacaoService.ts'
import { useSessao } from '@/sessao/sessaoContext.ts'

export interface CamposDeSenha {
  senhaAtual: string
  novaSenha: string
  confirmacao: string
}

const CAMPOS_VAZIOS: CamposDeSenha = { senhaAtual: '', novaSenha: '', confirmacao: '' }

/** Confere o que dá para conferir sem o servidor. Lança `Error` com a mensagem para o usuário. */
export function validarNovaSenha(novaSenha: string, confirmacao: string): void {
  if (novaSenha.length < SENHA_MINIMA) throw new Error(`A nova senha tem ${novaSenha.length} caracteres. Use ao menos ${SENHA_MINIMA}.`)
  if (novaSenha !== confirmacao) throw new Error('A confirmação não é igual à nova senha.')
}

export interface TrocaDeSenha {
  campos: CamposDeSenha
  definirCampo: (nome: keyof CamposDeSenha, valor: string) => void
  envio: EnvioDeFormulario
}

/** Estado e envio do formulário de troca de senha. Sessão vencida (401) leva ao login em vez de só mostrar o erro. */
export function useTrocaDeSenha(): TrocaDeSenha {
  const { mostrar } = useToast()
  const { recarregar } = useSessao()
  const [campos, definirCampos] = useState(CAMPOS_VAZIOS)

  const envio = useEnvioDeFormulario(async () => {
    validarNovaSenha(campos.novaSenha, campos.confirmacao)
    try {
      await trocarSenhaDoPainel({ senhaAtual: campos.senhaAtual, novaSenha: campos.novaSenha })
    } catch (erro) {
      if (erro instanceof ErroDeApi && erro.status === 401) await recarregar()
      throw erro
    }
    definirCampos(CAMPOS_VAZIOS)
    mostrar('sucesso', 'Senha alterada.')
  })

  return { campos, definirCampo: (nome, valor) => definirCampos((atuais) => ({ ...atuais, [nome]: valor })), envio }
}
