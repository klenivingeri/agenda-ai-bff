import { useState } from 'react'
import { ENDERECO_DOS_TERMOS_DO_ENIV, VERSAO_DOS_TERMOS } from '../../shared/termos.ts'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { aceitarTermosDeUso } from '@/services/autenticacaoService.ts'
import { useSessao } from './sessaoContext.ts'

/** Em desenvolvimento o domínio do Eniv não existe: abre os Termos locais, em /eniv/termos. */
const ENDERECO_DOS_TERMOS = import.meta.env.DEV ? '/eniv/termos' : ENDERECO_DOS_TERMOS_DO_ENIV

/**
 * Tela que o admin vê no primeiro login (e quando os Termos mudam): ele aceita em nome do negócio, e o servidor guarda quem, quando e qual versão.
 * Só aparece quando a sessão traz `aceitePendente` (shared/termos.ts); com a exigência desligada ela nunca é montada.
 */
/** Aceitar: registra no servidor e recarrega a sessão (que volta sem a pendência). */
function useAceitar() {
  const { recarregar } = useSessao()
  const [enviando, definirEnviando] = useState(false)
  const [erro, definirErro] = useState<string | null>(null)

  const aceitar = async (): Promise<void> => {
    definirEnviando(true)
    definirErro(null)
    try {
      await aceitarTermosDeUso(VERSAO_DOS_TERMOS)
      await recarregar()
    } catch (e) {
      definirErro(e instanceof Error ? e.message : 'Não foi possível registrar o aceite. Tente de novo.')
      definirEnviando(false)
    }
  }

  return { enviando, erro, aceitar }
}

export function AceiteDosTermos() {
  const { sair } = useSessao()
  const { enviando, erro, aceitar } = useAceitar()

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <Card className="space-y-4 py-6">
        <h1 className="text-xl font-extrabold tracking-tight text-text-default">Termos de uso do Eniv</h1>
        <p className="text-sm text-neutro-600">
          Antes de usar o painel, leia e aceite os termos em nome do seu negócio.
        </p>
        <a href={ENDERECO_DOS_TERMOS} target="_blank" rel="noreferrer" className="inline-block text-sm font-semibold text-text-default underline">Ler os Termos de uso (abre em outra aba)</a>
        <MensagemDeErro mensagem={erro} />
        <div className="flex flex-col gap-2">
          <Button carregando={enviando} onClick={() => void aceitar()} className="w-full">Li e aceito os Termos de uso</Button>
          <Button variante="fantasma" onClick={() => void sair()} className="w-full">Sair</Button>
        </div>
      </Card>
    </div>
  )
}
