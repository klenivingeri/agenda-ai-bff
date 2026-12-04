import type { TabelaDeRotas } from '../http/roteador.ts'
import { agendarPelaEquipe, agirNoAgendamento, bloquearHoraDoBarbeiro, consultarAgendaDoPainel, desbloquearHoraDoBarbeiro, editarAgendamentoPelaEquipe } from './agendaDoPainel.ts'
import { cancelarMeuAgendamento, consultarStatusDoAgendamento, incluirAgendamento, listarMeusAgendamentos } from './agendamentos.ts'
import { aceitarTermos, consultarSessao, entrarNoPainel, sairDoPainel, trocarTema } from './auth.ts'
import { consultarPerfil, entrarComGoogle, sairDaConta } from './cliente.ts'
import { consultarAssinatura, iniciarAssinaturaDoMercadoPago, vincularAssinaturaDoMercadoPago } from './assinaturaAdmin.ts'
import { cadastrarCliente, consultarCliente, consultarClientes, editarDadosDoCliente, excluirDadosDoCliente } from './clientesAdmin.ts'
import { consultarCatalogoAdmin, editarCategoria, editarServico, incluirCategoria, incluirServico } from './catalogoAdmin.ts'
import { consultarConfiguracaoAdmin, editarConfiguracao } from './configuracaoAdmin.ts'
import { consultarEstatisticasDeServicos } from './estatisticasDeServicos.ts'
import { consultarEstatisticasDoMembro, consultarMinhasEstatisticas } from './estatisticasDoMembro.ts'
import { consultarEquipe, editarMembro, incluirMembro } from './equipeAdmin.ts'
import { consultarHorariosLivres } from './horariosLivres.ts'
import { consultarArquivoDeMarca, consultarManifestDoPainel, consultarManifestDoSite, consultarPaginaDoSite } from './marca.ts'
import { receberAvisoDoMercadoPago } from './mercadoPago.ts'
import { inscreverClienteNoPush, inscreverEquipeNoPush } from './push.ts'
import { consultarSaude } from './saude.ts'
import { consultarPaginaDoEniv } from './paginaDoEniv.ts'
import { consultarSitePublico } from './sitePublico.ts'

export const ROTAS: TabelaDeRotas = {
  'GET /saude': consultarSaude,
  'GET /eniv/pagina': consultarPaginaDoEniv,
  'GET /site': consultarSitePublico,
  'GET /site/manifest.webmanifest': consultarManifestDoSite,
  'GET /site/manifest-painel.webmanifest': consultarManifestDoPainel,
  'GET /site/pagina': consultarPaginaDoSite,
  'GET /site/marca/:arquivo': consultarArquivoDeMarca,
  'POST /mercadopago/webhook': receberAvisoDoMercadoPago,
  'GET /horarios': consultarHorariosLivres,
  'POST /agendamentos': incluirAgendamento,
  'GET /agendamentos': listarMeusAgendamentos,
  'POST /agendamentos/:codigo/cancelar': cancelarMeuAgendamento,
  'GET /agendamentos/:codigo': consultarStatusDoAgendamento,
  'POST /push/inscricoes': inscreverClienteNoPush,
  'POST /cliente/entrar': entrarComGoogle,
  'GET /cliente/perfil': consultarPerfil,
  'POST /cliente/sair': sairDaConta,
  'POST /auth/google': entrarNoPainel,
  'GET /auth/sessao': consultarSessao,
  'POST /auth/logout': sairDoPainel,
  'PUT /auth/tema': trocarTema,
  'POST /auth/aceite-termos': aceitarTermos,
  'GET /painel/agenda': consultarAgendaDoPainel,
  'POST /painel/push/inscricoes': inscreverEquipeNoPush,
  'POST /painel/agendamentos': agendarPelaEquipe,
  'PUT /painel/agendamentos/:codigo': editarAgendamentoPelaEquipe,
  'POST /painel/agendamentos/:codigo/acao': agirNoAgendamento,
  'POST /painel/bloqueios': bloquearHoraDoBarbeiro,
  'DELETE /painel/bloqueios/:codigo': desbloquearHoraDoBarbeiro,
  'GET /painel/clientes': consultarClientes,
  'POST /painel/clientes': cadastrarCliente,
  'GET /painel/clientes/:clienteId': consultarCliente,
  'PUT /painel/clientes/:clienteId': editarDadosDoCliente,
  'DELETE /painel/clientes/:clienteId': excluirDadosDoCliente,
  'GET /painel/catalogo': consultarCatalogoAdmin,
  'POST /painel/categorias': incluirCategoria,
  'PUT /painel/categorias/:id': editarCategoria,
  'GET /painel/servicos/estatisticas': consultarEstatisticasDeServicos,
  'POST /painel/servicos': incluirServico,
  'PUT /painel/servicos/:id': editarServico,
  'GET /painel/configuracao': consultarConfiguracaoAdmin,
  'PUT /painel/configuracao': editarConfiguracao,
  'GET /painel/assinatura': consultarAssinatura,
  'POST /painel/assinatura/iniciar': iniciarAssinaturaDoMercadoPago,
  'POST /painel/assinatura/vinculo': vincularAssinaturaDoMercadoPago,
  'GET /painel/equipe': consultarEquipe,
  'POST /painel/equipe': incluirMembro,
  'PUT /painel/equipe/:id': editarMembro,
  'GET /painel/equipe/:id/estatisticas': consultarEstatisticasDoMembro,
  'GET /painel/perfil/estatisticas': consultarMinhasEstatisticas,
}
