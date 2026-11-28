import { Destaques } from './Destaques.tsx'
import { SecaoDaPagina, TituloDaSecao } from './blocos.tsx'
import { DESTAQUES_DO_PAINEL, PASSOS_DO_CLIENTE } from './conteudo.ts'
import { MaquetePainel } from './maquetes/MaquetePainel.tsx'
import { MaqueteCelular } from './maquetes/MaqueteCelular.tsx'

/** O lado do cliente: agendar leva menos de um minuto, e dá para ver as duas telas principais. */
export function ComoFunciona() {
  return (
    <SecaoDaPagina id="como-funciona">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div>
          <TituloDaSecao chamada="Para o seu cliente" titulo="Agendar leva menos de um minuto" texto="Do celular, sem baixar nada. O Eniv só mostra os horários em que tudo cabe, então não existe agendamento que não dá certo." />
          <Destaques itens={PASSOS_DO_CLIENTE} />
        </div>
        <div className="flex justify-center gap-4 sm:gap-6">
          <MaqueteCelular tela="servicos" className="sm:mt-10" />
          <MaqueteCelular tela="horarios" className="hidden sm:block" />
        </div>
      </div>
    </SecaoDaPagina>
  )
}

/** O lado do dono: o painel de controle, com a agenda em primeiro plano. */
export function PainelDeControle() {
  return (
    <SecaoDaPagina id="painel">
      <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_1fr]">
        <MaquetePainel className="order-2 lg:order-1" />
        <div className="order-1 lg:order-2">
          <TituloDaSecao chamada="Para você" titulo="Um painel de controle completo, do tamanho do seu negócio" texto="Veja o dia inteiro de relance, confirme pendências com um toque e acompanhe como o negócio está indo." />
          <Destaques itens={DESTAQUES_DO_PAINEL} />
        </div>
      </div>
    </SecaoDaPagina>
  )
}
