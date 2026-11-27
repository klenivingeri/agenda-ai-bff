import { useState } from 'react'
import type { ConfiguracaoAdminDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { PillTabs, type AbaDePilula } from '@/components/ui/PillTabs.tsx'
import { AbaAgenda } from './AbaAgenda.tsx'
import { AbaAviso } from './AbaAviso.tsx'
import { AbaFuncionamento } from './AbaFuncionamento.tsx'
import { AbaSobre } from './AbaSobre.tsx'
import { useFormularioDaConfiguracao, type PropsDaAba } from './useFormularioDaConfiguracao.ts'

const ABAS: readonly AbaDePilula[] = [
  { id: 'sobre', rotulo: 'Sobre' },
  { id: 'aviso', rotulo: 'Aviso' },
  { id: 'funcionamento', rotulo: 'Funcionamento' },
  { id: 'agenda', rotulo: 'Agenda' },
]

function ConteudoDaAba({ aba, ...props }: PropsDaAba & { aba: string }) {
  if (aba === 'aviso') return <AbaAviso {...props} />
  if (aba === 'funcionamento') return <AbaFuncionamento {...props} />
  if (aba === 'agenda') return <AbaAgenda {...props} />
  return <AbaSobre {...props} />
}

/** As abas da configuração num só formulário: um botão Salvar grava tudo. */
export function EditorDaConfiguracao({ configuracao }: { configuracao: ConfiguracaoAdminDto }) {
  const [aba, definirAba] = useState('sobre')
  const { campos, mudar, envio } = useFormularioDaConfiguracao(configuracao)

  return (
    <form onSubmit={envio.enviar} className="space-y-4" noValidate>
      <PillTabs abas={ABAS} ativa={aba} aoMudar={definirAba} rotulo="Configuração" />
      <ConteudoDaAba aba={aba} campos={campos} mudar={mudar} />
      <MensagemDeErro mensagem={envio.erro} />
      <Button type="submit" carregando={envio.carregando}>
        Salvar configuração
      </Button>
    </form>
  )
}
