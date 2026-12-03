import { Trash2 } from 'lucide-react'
import type { BarbeiroPublicoDto, CategoriaDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import type { CamposDaPessoa } from './camposDoAgendamentoDaEquipe.ts'
import { formatarTelefone, mascararTelefone, normalizarTelefone } from '@/lib/telefone.ts'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { BotaoCadastrarCliente } from './AvisoSemCadastro.tsx'
import { NomeComSugestoes } from './NomeComSugestoes.tsx'
import { useBuscaDeClientes, type Busca } from './useBuscaDeClientes.ts'
import { ServicosDaPessoa } from './ServicosDaPessoa.tsx'

interface PessoaDoAgendamentoProps {
  indice: number
  pessoa: CamposDaPessoa
  barbeiros: readonly BarbeiroPublicoDto[]
  categorias: readonly CategoriaDto[]
  /** Horários "HH:mm" do select, já no dia e no expediente do barbeiro desta pessoa. */
  horas: readonly string[]
  /** Só a primeira pessoa mostra o campo do dia (o dia é um só para todas). */
  dia?: { valor: string; aoMudar: (data: string) => void }
  /** Só com mais de um barbeiro e a barbearia deixando o cliente escolher; senão o campo some e vale o primeiro da lista. */
  mostrarBarbeiro: boolean
  /** Com uma só pessoa não há o que remover. */
  podeRemover: boolean
  /** Edição: nome e telefone são do cliente (ficam na tela Clientes), então só dia, horário, barbeiro e serviços mudam. */
  somenteAgendamento?: boolean
  aoMudar: (parcial: Partial<CamposDaPessoa>) => void
  aoRemover: () => void
}

/** "Pessoa N" e a lixeira só aparecem com mais de uma pessoa; sozinha, o cartão não precisa de título. */
function Cabecalho({ indice, podeRemover, aoRemover }: Pick<PessoaDoAgendamentoProps, 'indice' | 'podeRemover' | 'aoRemover'>) {
  if (!podeRemover) return null
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-neutro-500">Pessoa {indice + 1}</h3>
      <Button variante="fantasma" tamanho="icone" aria-label={`Remover pessoa ${indice + 1}`} onClick={aoRemover}>
        <Trash2 aria-hidden="true" className="h-4 w-4" />
      </Button>
    </div>
  )
}

const mesmoNome = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Nome e telefone (válido) preenchidos, sem cliente escolhido, e nenhum dos dois bate com um cadastro (só vale depois de a busca responder ao que está na tela). */
function useSemCadastro(pessoa: CamposDaPessoa, buscaNome: Busca | null): boolean {
  const buscaTelefone = useBuscaDeClientes(pessoa.telefone.replace(/\D/g, ''))
  const nome = pessoa.nome.trim()
  const digitos = normalizarTelefone(pessoa.telefone)
  if (pessoa.clienteId || nome === '' || digitos === null || buscaNome === null || buscaNome.termo !== nome) return false
  const telefoneCadastrado = (buscaTelefone?.clientes ?? []).some((cliente) => cliente.telefone === digitos)
  return !telefoneCadastrado && !buscaNome.clientes.some((cliente) => mesmoNome(cliente.nome, nome))
}

/** Nome e telefone para digitar (com o botão de cadastrar ao lado quando não há cadastro); na edição, só o nome, em texto. */
function DadosDoCliente({ pessoa, somenteLeitura, aoMudar }: { pessoa: CamposDaPessoa; somenteLeitura: boolean; aoMudar: (parcial: Partial<CamposDaPessoa>) => void }) {
  const buscaNome = useBuscaDeClientes(pessoa.nome)
  const semCadastro = useSemCadastro(pessoa, buscaNome)
  const escolher = (c: ClientePainelDto) => aoMudar({ nome: c.nome, telefone: c.telefone ? formatarTelefone(c.telefone) : '', clienteId: c.clienteId })
  if (somenteLeitura) return <p className="text-sm font-semibold text-text-default">{pessoa.nome}</p>
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <NomeComSugestoes nome={pessoa.nome} busca={buscaNome} aoDigitar={(nome) => aoMudar({ nome, clienteId: undefined })} aoEscolher={escolher} />
        </div>
        {semCadastro && <BotaoCadastrarCliente nome={pessoa.nome.trim()} telefone={pessoa.telefone} aoCadastrar={escolher} />}
      </div>
      <CampoDeTexto rotulo="Telefone (WhatsApp)" type="tel" autoComplete="off" dica="Pode ficar em branco se ainda não tiver o contato." value={pessoa.telefone} onChange={(e) => aoMudar({ telefone: mascararTelefone(e.target.value), clienteId: undefined })} />
    </div>
  )
}

/** Horários que o barbeiro atende no dia (expediente, sem almoço); sem horário escolhido, pede para escolher. */
function CampoDaHora({ pessoa, horas, aoMudar }: Pick<PessoaDoAgendamentoProps, 'pessoa' | 'horas' | 'aoMudar'>) {
  return (
    <CampoDeSelecao rotulo="Horário" required value={pessoa.hora} onChange={(e) => aoMudar({ hora: e.target.value })}>
      {pessoa.hora === '' && <option value="">Selecione</option>}
      {horas.map((hora) => (
        <option key={hora} value={hora}>
          {hora}
        </option>
      ))}
    </CampoDeSelecao>
  )
}

function CampoDoBarbeiro({ pessoa, barbeiros, aoMudar }: Pick<PessoaDoAgendamentoProps, 'pessoa' | 'barbeiros' | 'aoMudar'>) {
  return (
    <CampoDeSelecao rotulo="Barbeiro" required value={pessoa.barbeiroId} onChange={(e) => aoMudar({ barbeiroId: e.target.value })}>
      {barbeiros.map((barbeiro) => (
        <option key={barbeiro.id} value={barbeiro.id}>
          {barbeiro.nome}
        </option>
      ))}
    </CampoDeSelecao>
  )
}

/** Primeira pessoa: Dia | Horário e, abaixo, o barbeiro. As demais (mesmo dia): Barbeiro | Horário. */
function QuandoEComQuem({ dia, mostrarBarbeiro, ...props }: Pick<PessoaDoAgendamentoProps, 'dia' | 'mostrarBarbeiro' | 'pessoa' | 'horas' | 'barbeiros' | 'aoMudar'>) {
  const hora = <CampoDaHora pessoa={props.pessoa} horas={props.horas} aoMudar={props.aoMudar} />
  const barbeiro = mostrarBarbeiro && <CampoDoBarbeiro pessoa={props.pessoa} barbeiros={props.barbeiros} aoMudar={props.aoMudar} />
  if (!dia) return <div className="grid grid-cols-2 gap-3">{barbeiro}{hora}</div>
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <CampoDeTexto rotulo="Dia" required type="date" value={dia.valor} onChange={(e) => dia.aoMudar(e.target.value)} />
        {hora}
      </div>
      {barbeiro}
    </>
  )
}

/** Uma pessoa do agendamento: nome, telefone, quando (dia e horário), com qual barbeiro e os serviços dela. */
export function PessoaDoAgendamento({ indice, pessoa, barbeiros, categorias, horas, dia, mostrarBarbeiro, podeRemover, somenteAgendamento = false, aoMudar, aoRemover }: PessoaDoAgendamentoProps) {
  return (
    <Card className="space-y-3">
      <Cabecalho indice={indice} podeRemover={podeRemover} aoRemover={aoRemover} />
      <DadosDoCliente pessoa={pessoa} somenteLeitura={somenteAgendamento} aoMudar={aoMudar} />
      <QuandoEComQuem dia={dia} mostrarBarbeiro={mostrarBarbeiro} pessoa={pessoa} horas={horas} barbeiros={barbeiros} aoMudar={aoMudar} />
      <ServicosDaPessoa categorias={categorias} itens={pessoa.itens} aoMudar={(itens) => aoMudar({ itens })} />
    </Card>
  )
}
