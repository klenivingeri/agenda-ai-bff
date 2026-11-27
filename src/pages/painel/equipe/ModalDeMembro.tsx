import { LIMITES_EQUIPE, PAPEIS, type FuncionamentoDiaDto, type MembroAdminDto, type Papel } from '../../../../shared/contracts.ts'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { ROTULO_DO_PAPEL } from '@/lib/papeis.ts'
import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { RodapeDoFormulario } from '../servicos/RodapeDoFormulario.tsx'
import { HorarioDoMembro } from './HorarioDoMembro.tsx'
import { ListaDeFolgas } from './ListaDeFolgas.tsx'
import { useFormularioDeMembro, type FormularioDeMembro } from './useFormularioDeMembro.ts'

function Titulo({ texto }: { texto: string }) {
  return <h3 className="pt-2 text-sm font-semibold uppercase tracking-wide text-neutro-500">{texto}</h3>
}

interface DadosProps {
  formulario: FormularioDeMembro
  /** Convite: pede e-mail e senha. Edição: o e-mail só aparece, sem mudar. */
  convite: boolean
  /** Quem edita a si mesmo não muda o próprio papel nem se desativa (o BFF também recusa). */
  ehVoceMesmo: boolean
}

function CamposDeAcesso({ formulario: { campos, mudar }, convite }: DadosProps) {
  return (
    <>
      <CampoDeTexto rotulo="Nome" required maxLength={LIMITES_EQUIPE.nome} value={campos.nome} onChange={(e) => mudar({ nome: e.target.value })} />
      <CampoDeTexto rotulo="E-mail" type="email" autoComplete="off" required readOnly={!convite} value={campos.email} onChange={(e) => mudar({ email: e.target.value })} />
      {convite && <CampoDeTexto rotulo="Senha inicial" type="text" autoComplete="off" dica="Ao menos 8 caracteres. A pessoa troca depois no Perfil." value={campos.senha} onChange={(e) => mudar({ senha: e.target.value })} />}
    </>
  )
}

/** O admin pode ser o próprio barbeiro: basta ligar "atende" nele, sem criar uma segunda conta. */
function CamposDePapel({ formulario: { campos, mudar }, ehVoceMesmo }: DadosProps) {
  return (
    <>
      <CampoDeSelecao rotulo="Papel" disabled={ehVoceMesmo} value={campos.papel} onChange={(e) => mudar({ papel: e.target.value as Papel })}>
        {PAPEIS.map((papel) => (
          <option key={papel} value={papel}>
            {ROTULO_DO_PAPEL[papel]}
          </option>
        ))}
      </CampoDeSelecao>
      <Interruptor rotulo="Atende clientes (aparece como barbeiro)" descricao="Aparece na escolha de barbeiro e recebe agendamentos na agenda. Defina o horário semanal abaixo." marcado={campos.atende} aoMudar={(atende) => mudar({ atende })} />
      {!ehVoceMesmo && <Interruptor rotulo="Ativo (pode entrar no painel)" descricao="Desativado, a pessoa perde o acesso ao painel e deixa de receber agendamentos." marcado={campos.ativo} aoMudar={(ativo) => mudar({ ativo })} />}
    </>
  )
}

function CamposDePermissoes({ formulario: { campos, mudar } }: DadosProps) {
  return (
    <>
      <Interruptor rotulo="Recebe avisos de agendamento" descricao="Recebe notificação quando um cliente agenda ou cancela." marcado={campos.recebeAvisos} aoMudar={(recebeAvisos) => mudar({ recebeAvisos })} />
      <Interruptor rotulo="Pode confirmar contato do cliente" descricao="Pode marcar que o cliente já falou com a barbearia, confirmando o agendamento." marcado={campos.confirmaContato} aoMudar={(confirmaContato) => mudar({ confirmaContato })} />
    </>
  )
}

interface ModalDeMembroProps {
  /** `null` convida alguém novo. */
  membro: MembroAdminDto | null
  /** Horário da barbearia: quem entra herda dele, e ninguém trabalha fora. */
  funcionamento: readonly FuncionamentoDiaDto[]
  aoFechar: () => void
  aoConcluir: () => Promise<void>
}

/** Acesso, papel, permissões, horário semanal e folgas, num só formulário. */
function FormularioDoMembro({ membro, funcionamento, aoFechar, aoConcluir }: ModalDeMembroProps) {
  const formulario = useFormularioDeMembro(membro, funcionamento, aoConcluir)
  const idDeQuemEdita = useUsuarioLogado().id
  const dados = { formulario, convite: membro === null, ehVoceMesmo: membro?.id === idDeQuemEdita }

  return (
    <form onSubmit={formulario.envio.enviar} className="space-y-4" noValidate>
      <CamposDeAcesso {...dados} />
      <CamposDePapel {...dados} />
      <Titulo texto="Permissões" />
      <CamposDePermissoes {...dados} />
      <Titulo texto="Horário semanal" />
      <HorarioDoMembro dias={formulario.campos.dias} funcionamento={funcionamento} aoMudarDia={formulario.mudarDia} />
      <Titulo texto="Folgas" />
      <ListaDeFolgas folgas={formulario.campos.folgas} aoMudar={formulario.mudarFolgas} />
      <MensagemDeErro mensagem={formulario.envio.erro} />
      <RodapeDoFormulario carregando={formulario.envio.carregando} aoCancelar={aoFechar} />
    </form>
  )
}

/** Convida ou edita alguém da equipe. */
export function ModalDeMembro(props: ModalDeMembroProps) {
  return (
    <Modal titulo={props.membro ? 'Editar membro' : 'Novo membro'} aoFechar={props.aoFechar}>
      <FormularioDoMembro {...props} />
    </Modal>
  )
}
