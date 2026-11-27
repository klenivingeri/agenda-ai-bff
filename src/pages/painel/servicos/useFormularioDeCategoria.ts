import { useState } from 'react'
import type { CategoriaAdminDto } from '../../../../shared/contracts.ts'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { editarCategoria, incluirCategoria } from '@/services/catalogoService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'
import { camposDaCategoria, paraCategoriaPedido, type CamposDaCategoria } from './camposDaCategoria.ts'

export interface FormularioDeCategoria {
  campos: CamposDaCategoria
  mudar: (parcial: Partial<CamposDaCategoria>) => void
  envio: EnvioDeFormulario
}

/** Estado e envio do formulário de categoria. `aoConcluir` roda depois de salvar (recarrega a lista e fecha o modal). */
export function useFormularioDeCategoria(categoria: CategoriaAdminDto | null, aoConcluir: () => Promise<void>): FormularioDeCategoria {
  const [campos, definirCampos] = useState(() => camposDaCategoria(categoria))
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()

  const envio = useEnvioDeFormulario(async () => {
    const pedido = paraCategoriaPedido(campos)
    await comSessao(() => (categoria ? editarCategoria(categoria.id, pedido) : incluirCategoria(pedido)))
    mostrar('sucesso', categoria ? 'Categoria salva.' : 'Categoria criada.')
    await aoConcluir()
  })

  return { campos, mudar: (parcial) => definirCampos((atuais) => ({ ...atuais, ...parcial })), envio }
}
