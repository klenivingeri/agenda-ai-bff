import { useState } from 'react'
import { LIMITES_AGENDAMENTO } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { useEnvioDeFormulario, type EnvioDeFormulario } from '@/hooks/useEnvioDeFormulario.ts'
import { lerContato } from '@/lib/clienteDoNavegador.ts'
import { normalizarTelefone } from '@/lib/telefone.ts'
import { storage } from '@/services/storageService.ts'

type AoConfirmar = (nome: string, telefone: string) => Promise<void>

interface CamposDeContato {
  nome: string
  telefone: string
  erroDoTelefone: string | undefined
  definirNome: (valor: string) => void
  definirTelefone: (valor: string) => void
  envio: EnvioDeFormulario
}

/** Campos já preenchidos com o que o cliente digitou da última vez; só envia com telefone que dê para entender. */
function useCamposDeContato(aoConfirmar: AoConfirmar): CamposDeContato {
  const [guardado] = useState(() => lerContato(storage))
  const [nome, definirNome] = useState(guardado?.nome ?? '')
  const [telefone, definirTelefone] = useState(guardado?.telefone ?? '')
  const [erroDoTelefone, definirErroDoTelefone] = useState<string | undefined>()

  const envio = useEnvioDeFormulario(async () => {
    const normalizado = normalizarTelefone(telefone)
    definirErroDoTelefone(normalizado ? undefined : 'Informe o DDD e o número (ex.: 11 99999-8888).')
    if (normalizado) await aoConfirmar(nome.trim(), normalizado)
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
      onChange={(e) => campos.definirTelefone(e.target.value)}
    />
  )
}

/** Nome e WhatsApp do cliente (obrigatórios, docs/explore.md, 2.6). `aoConfirmar` lança `Error` com o texto a mostrar. */
export function FormularioDeContato({ aoConfirmar }: { aoConfirmar: AoConfirmar }) {
  const campos = useCamposDeContato(aoConfirmar)

  return (
    <form onSubmit={campos.envio.enviar} className="space-y-4" noValidate>
      <CampoDeTexto rotulo="Seu nome" autoComplete="name" required maxLength={LIMITES_AGENDAMENTO.nomeCliente} value={campos.nome} onChange={(e) => campos.definirNome(e.target.value)} />
      <CampoDeTelefone campos={campos} />
      <MensagemDeErro mensagem={campos.envio.erro} />
      <Button type="submit" carregando={campos.envio.carregando} className="w-full">
        Confirmar agendamento
      </Button>
    </form>
  )
}
