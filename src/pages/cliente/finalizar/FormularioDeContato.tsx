import { useState, type ReactNode } from 'react'
import { LIMITES_AGENDAMENTO, type PerfilClienteDto } from '../../../../shared/contracts.ts'
import { AvisoLegal } from '@/legal/LinksLegais.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { lerContato } from '@/lib/clienteDoNavegador.ts'
import { formatarTelefone, mascararTelefone, normalizarTelefone } from '@/lib/telefone.ts'
import { storage } from '@/services/storageService.ts'

type AoConfirmar = (nome: string, telefone: string) => Promise<void>

const AVISO_DO_VINCULO = 'Para finalizar o agendamento, vincule a sua conta Google no botão acima.'

interface CamposDeContato {
  nome: string
  telefone: string
  erroDoTelefone: string | undefined
  definirNome: (valor: string) => void
  definirTelefone: (valor: string) => void
  envio: EnvioDeFormulario
}

/** Logado, o cadastro da conta vale mais que o guardado no navegador (que pode ser de outro aparelho ou de outra pessoa). */
function contatoInicial(perfil: PerfilClienteDto | null | undefined): { nome: string; telefone: string } {
  const guardado = lerContato(storage)
  const daConta = perfil?.conta ? perfil : null
  const telefone = daConta?.telefone ? formatarTelefone(daConta.telefone) : guardado?.telefone
  return { nome: daConta?.nome ?? guardado?.nome ?? '', telefone: telefone ?? '' }
}

/** Campos já preenchidos (conta ou última digitação); só envia com telefone que dê para entender. */
function useCamposDeContato(aoConfirmar: AoConfirmar, exigeVinculo: boolean, perfil: PerfilClienteDto | null | undefined): CamposDeContato {
  const [inicial] = useState(() => contatoInicial(perfil))
  const [nome, definirNome] = useState(inicial.nome)
  const [telefone, definirTelefone] = useState(inicial.telefone)
  const [erroDoTelefone, definirErroDoTelefone] = useState<string | undefined>()

  const envio = useEnvioDeFormulario(async () => {
    const normalizado = normalizarTelefone(telefone)
    definirErroDoTelefone(normalizado ? undefined : 'Informe o DDD e o número (ex.: 11 99999-8888).')
    if (!normalizado) return
    if (exigeVinculo) throw new Error(AVISO_DO_VINCULO)
    await aoConfirmar(nome.trim(), normalizado)
  })

  return { nome, telefone, erroDoTelefone, definirNome, definirTelefone, envio }
}

function CampoDeTelefone({ campos }: { campos: CamposDeContato }) {
  return (
    <CampoDeTexto
      rotulo="WhatsApp"
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      required
      value={campos.telefone}
      erro={campos.erroDoTelefone}
      dica="Usamos para confirmar o seu agendamento."
      onChange={(e) => campos.definirTelefone(mascararTelefone(e.target.value))}
    />
  )
}

interface FormularioDeContatoProps {
  aoConfirmar: AoConfirmar
  /** Bloco do vínculo com o Google, mostrado acima do "Confirmar". Quando há, confirmar só funciona depois de vincular a conta. */
  vinculo?: ReactNode
  /** Perfil do cliente; com conta Google, nome e WhatsApp já cadastrados preenchem os campos. */
  perfil?: PerfilClienteDto | null
}

/** Nome e WhatsApp do cliente (obrigatórios, docs/explore.md, 2.6). `aoConfirmar` lança `Error` com o texto a mostrar. */
export function FormularioDeContato({ aoConfirmar, vinculo, perfil }: FormularioDeContatoProps) {
  const campos = useCamposDeContato(aoConfirmar, Boolean(vinculo), perfil)

  return (
    <form onSubmit={campos.envio.enviar} className="space-y-4" noValidate>
      <CampoDeTexto rotulo="Seu nome" autoComplete="name" required maxLength={LIMITES_AGENDAMENTO.nomeCliente} value={campos.nome} onChange={(e) => campos.definirNome(e.target.value)} />
      <CampoDeTelefone campos={campos} />
      {vinculo}
      <MensagemDeErro mensagem={campos.envio.erro} />
      <Button type="submit" carregando={campos.envio.carregando} className="w-full">
        Confirmar agendamento
      </Button>
      <AvisoLegal />
    </form>
  )
}
