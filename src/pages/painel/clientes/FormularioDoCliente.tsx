import { useState } from 'react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useEnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { formatarTelefone, mascararTelefone, normalizarTelefone } from '@/lib/telefone.ts'
import { criarCliente, editarCliente } from '@/services/clientesService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

interface FormularioDoClienteProps {
  /** Ausente: o formulário cadastra um cliente novo; presente, edita este. */
  cliente?: ClientePainelDto
  /** Busca o cliente e a lista de novo; roda depois de salvar. */
  aoSalvar: () => Promise<void>
}

/** Telefone como se digita no Brasil (com ou sem máscara) -> só dígitos com código do país, ou erro com o que foi recebido. */
function lerTelefoneDigitado(telefone: string): string {
  const digitos = normalizarTelefone(telefone)
  if (digitos !== null) return digitos
  throw new Error(`Telefone inválido (recebido: ${JSON.stringify(telefone)}). Use DDD e número, como (11) 99999-8888.`)
}

interface CamposDoCliente {
  nome: string
  telefone: string
  email: string
}

function useSalvarCliente(cliente: ClientePainelDto | undefined, aoSalvar: () => Promise<void>, campos: CamposDoCliente) {
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()
  return useEnvioDeFormulario(async () => {
    const pedido = { nome: campos.nome, telefone: lerTelefoneDigitado(campos.telefone), email: campos.email.trim() }
    await comSessao(() => (cliente ? editarCliente(cliente.clienteId, pedido) : criarCliente(pedido)))
    mostrar('sucesso', cliente ? 'Cliente atualizado.' : 'Cliente cadastrado.')
    await aoSalvar()
  })
}

/** Nome, telefone e e-mail (opcional) do cliente. O telefone aceita como se digita no Brasil, com ou sem máscara. */
export function FormularioDoCliente({ cliente, aoSalvar }: FormularioDoClienteProps) {
  const [nome, definirNome] = useState(cliente?.nome ?? '')
  const [telefone, definirTelefone] = useState(cliente ? formatarTelefone(cliente.telefone) : '')
  const [email, definirEmail] = useState(cliente?.email ?? '')
  const envio = useSalvarCliente(cliente, aoSalvar, { nome, telefone, email })

  return (
    <form onSubmit={envio.enviar} className="space-y-3" noValidate>
      <CampoDeTexto rotulo="Nome" autoComplete="off" required value={nome} onChange={(e) => definirNome(e.target.value)} />
      <CampoDeTexto rotulo="Telefone (WhatsApp)" type="tel" autoComplete="off" required value={telefone} onChange={(e) => definirTelefone(mascararTelefone(e.target.value))} />
      <CampoDeTexto rotulo="E-mail (opcional)" type="email" autoComplete="off" value={email} onChange={(e) => definirEmail(e.target.value)} />
      <MensagemDeErro mensagem={envio.erro} />
      <Button type="submit" carregando={envio.carregando} className="w-full">
        Salvar
      </Button>
    </form>
  )
}
