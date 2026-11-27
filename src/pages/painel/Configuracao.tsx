import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { buscarConfiguracaoAdmin } from '@/services/configuracaoService.ts'
import { EditorDaConfiguracao } from './configuracao/EditorDaConfiguracao.tsx'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

/** Configuração da barbearia (docs/explore.md, 2.8): sobre, aviso, funcionamento e agenda (com a confirmação). Só o admin. */
export function Configuracao() {
  const { estado, tentarDeNovo } = useRecursoDoPainel(buscarConfiguracaoAdmin)

  return (
    <>
      <PageHeader titulo="Configuração" descricao="Ajuste os dados da barbearia, o aviso, o funcionamento e a agenda." />
      {estado.situacao === 'carregando' && (
        <div className="space-y-2" aria-busy="true" aria-label="Carregando a configuração">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      )}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && <EditorDaConfiguracao configuracao={estado.dados} />}
    </>
  )
}
