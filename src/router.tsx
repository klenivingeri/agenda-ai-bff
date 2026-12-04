import type { ReactElement } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { ehHostDaPaginaDoEniv } from '../shared/enivHost.ts'
import type { PaginaDoPainel } from '../shared/permissoes.ts'
import { ClienteLayout } from '@/layouts/ClienteLayout.tsx'
import { NaoEncontrada } from '@/pages/NaoEncontrada.tsx'
import { Agendamento } from '@/pages/cliente/Agendamento.tsx'
import { EntrarCliente } from '@/pages/cliente/EntrarCliente.tsx'
import { Finalizar } from '@/pages/cliente/Finalizar.tsx'
import { Home } from '@/pages/cliente/Home.tsx'
import { Horario } from '@/pages/cliente/Horario.tsx'
import { MeusAgendamentos } from '@/pages/cliente/MeusAgendamentos.tsx'
import { PrivacidadeDaBarbearia, TermosDaBarbearia } from '@/legal/PaginaLegalBarbearia.tsx'
import { Kit } from '@/pages/dev/Kit.tsx'
import { Agenda } from '@/pages/painel/Agenda.tsx'
import { Assinatura } from '@/pages/painel/Assinatura.tsx'
import { Clientes } from '@/pages/painel/Clientes.tsx'
import { Configuracao } from '@/pages/painel/Configuracao.tsx'
import { EntrarPainel } from '@/pages/painel/EntrarPainel.tsx'
import { Equipe } from '@/pages/painel/Equipe.tsx'
import { RetornoDaAssinatura } from '@/pages/painel/RetornoDaAssinatura.tsx'
import { PerfilDoMembro } from '@/pages/painel/PerfilDoMembro.tsx'
import { PerfilPainel } from '@/pages/painel/PerfilPainel.tsx'
import { Servicos } from '@/pages/painel/Servicos.tsx'
import { ExigirAcesso } from '@/sessao/ExigirAcesso.tsx'
import { ExigirSessao } from '@/sessao/ExigirSessao.tsx'
import { RaizDoPainel } from '@/sessao/RaizDoPainel.tsx'

const rotasDoCliente: RouteObject[] = [
  { index: true, element: <Home /> },
  { path: 'horario', element: <Horario /> },
  { path: 'finalizar', element: <Finalizar /> },
  { path: 'agendamento/:codigo', element: <Agendamento /> },
  { path: 'meus-agendamentos', element: <MeusAgendamentos /> },
  { path: 'entrar', element: <EntrarCliente /> },
  { path: 'privacidade', element: <PrivacidadeDaBarbearia /> },
  { path: 'termos', element: <TermosDaBarbearia /> },
  { path: 'perfil', element: <Navigate to="/meus-agendamentos" replace /> },
  { path: '*', element: <NaoEncontrada /> },
]

// Cada página do painel só abre para os papéis que a tabela de `shared/permissoes.ts` permite.
const protegida = (pagina: PaginaDoPainel, elemento: ReactElement): ReactElement => <ExigirAcesso pagina={pagina}>{elemento}</ExigirAcesso>

const rotasDoPainel: RouteObject[] = [
  { index: true, element: protegida('agenda', <Agenda />) },
  { path: 'clientes', element: protegida('clientes', <Clientes />) },
  { path: 'servicos', element: protegida('servicos', <Servicos />) },
  { path: 'equipe', element: protegida('equipe', <Equipe />) },
  { path: 'equipe/:id', element: protegida('equipe', <PerfilDoMembro />) },
  { path: 'configuracao', element: protegida('configuracao', <Configuracao />) },
  { path: 'assinatura', element: protegida('assinatura', <Assinatura />) },
  { path: 'assinatura/retorno', element: protegida('assinatura', <RetornoDaAssinatura />) },
  { path: 'perfil', element: protegida('perfil', <PerfilPainel />) },
  { path: '*', element: <NaoEncontrada /> },
]

// O kit de interface só existe em desenvolvimento.
const rotasDeDesenvolvimento: RouteObject[] = import.meta.env.DEV ? [{ path: '/kit', element: <Kit /> }] : []

// A página do Eniv carrega sob demanda: quem abre o site de uma barbearia nunca baixa esse código.
const paginaDoEniv: RouteObject = { lazy: async () => ({ Component: (await import('@/pages/eniv/PaginaDoEniv.tsx')).default }) }

// Documentos legais do Eniv: também sob demanda, no mesmo endereço raiz da página da empresa.
const paginaLegalDoEniv = (caminho: string, exportado: 'PrivacidadeDoEniv' | 'TermosDoEniv' | 'ReembolsoDoEniv'): RouteObject => ({
  path: caminho,
  lazy: async () => ({ Component: (await import('@/legal/PaginaLegalEniv.tsx'))[exportado] }),
})

const rotasDoEniv: RouteObject[] = [
  paginaLegalDoEniv('/privacidade', 'PrivacidadeDoEniv'),
  paginaLegalDoEniv('/termos', 'TermosDoEniv'),
  paginaLegalDoEniv('/reembolso', 'ReembolsoDoEniv'),
  { path: '*', ...paginaDoEniv },
]

const rotasDasBarbearias: RouteObject[] = [
  {
    path: '/painel',
    element: <RaizDoPainel />,
    children: [
      { path: 'entrar', element: <EntrarPainel /> },
      { element: <ExigirSessao />, children: rotasDoPainel },
    ],
  },
  ...rotasDeDesenvolvimento,
  { path: '/eniv', ...paginaDoEniv },
  // Os documentos do Eniv também abrem em /eniv/...: é como se vê a página da empresa fora do eniv.com.br (desenvolvimento e prévia).
  paginaLegalDoEniv('/eniv/privacidade', 'PrivacidadeDoEniv'),
  paginaLegalDoEniv('/eniv/termos', 'TermosDoEniv'),
  paginaLegalDoEniv('/eniv/reembolso', 'ReembolsoDoEniv'),
  { path: '/', element: <ClienteLayout />, children: rotasDoCliente },
]

/** No endereço raiz do Eniv (eniv.com.br) só existe a página de apresentação; em qualquer outro host, o site e o painel da barbearia. */
export const router = createBrowserRouter(ehHostDaPaginaDoEniv(window.location.hostname) ? rotasDoEniv : rotasDasBarbearias)
