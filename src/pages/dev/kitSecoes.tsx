import { useState, type ReactNode } from 'react'
import { Scissors } from 'lucide-react'
import { Badge } from '@/components/ui/Badge.tsx'
import { Banner } from '@/components/ui/Banner.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { Contador } from '@/components/ui/Contador.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { PillTabs } from '@/components/ui/PillTabs.tsx'
import { Secao } from '@/components/ui/Secao.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { aplicarCorPrincipal } from '@/lib/brand.ts'
import { MARCAS } from '../../../shared/marcas.ts'

function SecaoDoKit({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Card className="space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-wide text-neutro-500">{titulo}</h2>
      {children}
    </Card>
  )
}

export function KitMarca() {
  return (
    <SecaoDoKit titulo="Cor da marca">
      <div className="flex flex-wrap gap-2">
        {MARCAS.map((marca) => (
          <Button key={marca.cor} variante="secundario" onClick={() => aplicarCorPrincipal(marca.cor)}>{marca.nome}</Button>
        ))}
      </div>
    </SecaoDoKit>
  )
}

export function KitBotoes() {
  return (
    <SecaoDoKit titulo="Botões e selos">
      <div className="flex flex-wrap gap-2">
        <Button>Primário</Button>
        <Button variante="secundario">Secundário</Button>
        <Button variante="perigo">Perigo</Button>
        <Button variante="fantasma">Fantasma</Button>
        <Button carregando>Salvando</Button>
        <Button disabled>Desativado</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge>Neutro</Badge><Badge variante="marca">Marca</Badge><Badge variante="alerta">Pendente</Badge>
        <Badge variante="sucesso">Confirmado</Badge><Badge variante="perigo">Cancelado</Badge>
      </div>
    </SecaoDoKit>
  )
}

export function KitAbas() {
  const [ativa, setAtiva] = useState('cabelo')
  const abas = [{ id: 'cabelo', rotulo: 'Cabelo' }, { id: 'barba', rotulo: 'Barba' }, { id: 'quimica', rotulo: 'Química' }, { id: 'extras', rotulo: 'Extras' }]
  return (
    <SecaoDoKit titulo="Abas e acordeão">
      <PillTabs abas={abas} ativa={ativa} aoMudar={setAtiva} rotulo="Categorias" />
      <Secao titulo="Cabelo" selo={<Badge variante="marca">2/3</Badge>}>
        <Contador valor={1} aoMudar={() => undefined} rotulo="Corte" maximo={3} />
      </Secao>
    </SecaoDoKit>
  )
}

export function KitCampos() {
  const [ligado, setLigado] = useState(true)
  return (
    <SecaoDoKit titulo="Campos">
      <CampoDeTexto rotulo="Nome" placeholder="Seu nome" dica="Como você quer ser chamado." />
      <CampoDeTexto rotulo="Telefone" defaultValue="123" erro="Informe o telefone com DDD." />
      <CampoDeSelecao rotulo="Barbeiro" defaultValue="">
        <option value="">Qualquer um</option>
        <option value="1">Barbeiro 1</option>
      </CampoDeSelecao>
      <Interruptor marcado={ligado} aoMudar={setLigado} rotulo="Permitir que o cliente escolha o barbeiro" />
    </SecaoDoKit>
  )
}

export function KitEstados() {
  return (
    <SecaoDoKit titulo="Estados vazios, de erro e de carga">
      <EmptyState icone={Scissors} titulo="Nenhum serviço ainda" descricao="Cadastre o primeiro serviço para começar." acao={<Button>Novo serviço</Button>} />
      <ErrorState aoTentarDeNovo={() => undefined} />
      <Skeleton />
      <Skeleton className="h-8 w-2/3" />
    </SecaoDoKit>
  )
}

export function KitSobreposicoes() {
  const [modal, setModal] = useState(false)
  const [aviso, setAviso] = useState(false)
  const toast = useToast()
  return (
    <SecaoDoKit titulo="Modal, toast e aviso">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setModal(true)}>Abrir modal</Button>
        <Button variante="secundario" onClick={() => toast.mostrar('sucesso', 'Agendamento confirmado.')}>Toast</Button>
        <Button variante="secundario" onClick={() => setAviso(true)}>Aviso</Button>
      </div>
      {modal && <Modal titulo="Exemplo de modal" aoFechar={() => setModal(false)}><p className="text-sm">Folha no celular, janela no computador.</p></Modal>}
      {aviso && <Banner mensagem="Hoje fechamos às 17h." aoFechar={() => setAviso(false)} />}
    </SecaoDoKit>
  )
}
