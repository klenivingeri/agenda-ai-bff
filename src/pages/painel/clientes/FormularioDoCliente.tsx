import { useState } from 'react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { formatarTelefone, normalizarTelefone } from '@/lib/telefone.ts'
import { editarCliente } from '@/services/clientesService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

interface FormularioDoClienteProps {
  cliente: ClientePainelDto
  /** Busca o cliente e a lista de novo; roda depois de salvar. */
  aoSalvar: () => Promise<void>
}

/** Telefone como se digita no Brasil (com ou sem máscara) -> só dígitos com código do país, ou erro com o que foi recebido. */
function lerTelefoneDigitado(telefone: string): string {
  const digitos = normalizarTelefone(telefone)
  if (digitos !== null) return digitos
  throw new Error(`Telefone inválido (recebido: ${JSON.stringify(telefone)}). Use DDD e número, como (11) 99999-8888.`)
}

function useSalvarCliente(cliente: ClientePainelDto, aoSalvar: () => Promise<void>, nome: string, telefone: string) {
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()
  return useEnvioDeFormulario(async () => {
    await comSessao(() => editarCliente(cliente.clienteId, { nome, telefone: lerTelefoneDigitado(telefone) }))
    mostrar('sucesso', 'Cliente atualizado.')
    await aoSalvar()
  })
}

/** Nome e telefone do cliente. O telefone aceita como se digita no Brasil, com ou sem máscara. */
export function FormularioDoCliente({ cliente, aoSalvar }: FormularioDoClienteProps) {
  const [nome, definirNome] = useState(cliente.nome)
  const [telefone, definirTelefone] = useState(formatarTelefone(cliente.telefone))
  const envio = useSalvarCliente(cliente, aoSalvar, nome, telefone)

  return (
    <form onSubmit={envio.enviar} className="space-y-3" noValidate>
      <CampoDeTexto rotulo="Nome" required value={nome} onChange={(e) => definirNome(e.target.value)} />
      <CampoDeTexto rotulo="Telefone (WhatsApp)" type="tel" required dica="Trocar o telefone volta o contato para não confirmado: o número novo precisa ser confirmado de novo." value={telefone} onChange={(e) => definirTelefone(e.target.value)} />
      <MensagemDeErro mensagem={envio.erro} />
      <Button type="submit" carregando={envio.carregando} className="w-full">
        Salvar
      </Button>
    </form>
  )
}
