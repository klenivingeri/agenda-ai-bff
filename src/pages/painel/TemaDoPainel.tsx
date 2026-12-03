import { useState } from 'react'
import { Paintbrush } from 'lucide-react'
import { MARCAS } from '../../../shared/marcas.ts'
import { SeletorDeMarca } from '@/components/SeletorDeMarca.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { trocarTemaDoPainel } from '@/services/autenticacaoService.ts'
import { useSessao, useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

/** Cor do painel de quem está logado. É só dele e não muda o site do cliente (essa é a cor da marca, em Configuração). */
function TemaDoPainel() {
  const { corDoPainel } = useUsuarioLogado()
  const { recarregar } = useSessao()
  const comSessao = useComSessaoVencida()
  const { mostrar } = useToast()

  const escolher = async (cor: string): Promise<void> => {
    try {
      await comSessao(() => trocarTemaDoPainel(cor))
      await recarregar()
    } catch (erro) {
      mostrar('erro', erro instanceof Error ? erro.message : 'Não foi possível salvar a cor.')
    }
  }

  return (
    <div className="space-y-2">
      <SeletorDeMarca valor={corDoPainel} marcas={MARCAS} rotulo="Cor do painel" onChange={(cor) => void escolher(cor)} />
      <p className="text-xs text-neutro-500">Vale só para você, neste painel. A cor do site do cliente é a da marca, em Configuração.</p>
    </div>
  )
}

/** Pincel do cabeçalho do perfil: abre o modal com as cores do painel. */
export function BotaoDoTema() {
  const [aberto, definirAberto] = useState(false)
  return (
    <>
      <Button variante="fantasma" tamanho="icone" aria-label="Tema do painel" title="Tema do painel" onClick={() => definirAberto(true)}>
        <Paintbrush aria-hidden="true" className="h-5 w-5" />
      </Button>
      {aberto && (
        <Modal titulo="Tema" aoFechar={() => definirAberto(false)}>
          <TemaDoPainel />
        </Modal>
      )}
    </>
  )
}
