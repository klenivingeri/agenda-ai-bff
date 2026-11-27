import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { buscarConfiguracaoAdmin } from '@/services/configuracaoService.ts'
import { buscarEquipe } from '@/services/equipeService.ts'
import { EditorDaEquipe } from './equipe/EditorDaEquipe.tsx'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

/** A equipe vem junto com o horário da barbearia, que limita o expediente de cada um. */
async function buscarEquipeComFuncionamento() {
  const [equipe, configuracao] = await Promise.all([buscarEquipe(), buscarConfiguracaoAdmin()])
  return { equipe, funcionamento: configuracao.funcionamento }
}

/** Equipe (docs/explore.md, 2.4 e 2.7): barbeiros, horários semanais, folgas, papéis e permissões. Só o admin. */
export function Equipe() {
  const { estado, recarregar, tentarDeNovo } = useRecursoDoPainel(buscarEquipeComFuncionamento)

  return (
    <>
      <PageHeader titulo="Equipe" descricao="Quem trabalha na barbearia, os horários e o que cada um pode fazer." />
      {estado.situacao === 'carregando' && (
        <div className="space-y-2" aria-busy="true" aria-label="Carregando a equipe">
          <Skeleton />
          <Skeleton />
        </div>
      )}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && <EditorDaEquipe equipe={estado.dados.equipe} funcionamento={estado.dados.funcionamento} aoAtualizar={recarregar} />}
    </>
  )
}
