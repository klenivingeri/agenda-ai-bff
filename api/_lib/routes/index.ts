import type { TabelaDeRotas } from '../http/roteador.ts'
import { agendarPelaEquipe, agirNoAgendamento, consultarAgendaDoPainel } from './agendaDoPainel.ts'
import { cancelarMeuAgendamento, consultarStatusDoAgendamento, incluirAgendamento, listarMeusAgendamentos } from './agendamentos.ts'
import { consultarSessao, entrarNoPainel, sairDoPainel, trocarSenha, trocarTema } from './auth.ts'
import { consultarPerfil, entrarComGoogle, sairDaConta } from './cliente.ts'
import { cancelarSolicitacao, consultarAssinatura, solicitarPlano } from './assinaturaAdmin.ts'
import { consultarCliente, consultarClientes, editarDadosDoCliente, excluirDadosDoCliente } from './clientesAdmin.ts'
import { consultarCatalogoAdmin, editarCategoria, editarServico, incluirCategoria, incluirServico } from './catalogoAdmin.ts'
import { consultarConfiguracaoAdmin, editarConfiguracao } from './configuracaoAdmin.ts'
import { consultarEstatisticasDeServicos } from './estatisticasDeServicos.ts'
import { consultarEstatisticasDoMembro, consultarMinhasEstatisticas } from './estatisticasDoMembro.ts'
import { consultarEquipe, editarMembro, incluirMembro, redefinirSenhaDoMembro } from './equipeAdmin.ts'
import { consultarHorariosLivres } from './horariosLivres.ts'
import { consultarArquivoDeMarca, consultarManifestDoSite, consultarPaginaDoSite } from './marca.ts'
import { inscreverClienteNoPush, inscreverEquipeNoPush } from './push.ts'
import { consultarSaude } from './saude.ts'
import { consultarSitePublico } from './sitePublico.ts'

export const ROTAS: TabelaDeRotas = {
  'GET /saude': consultarSaude,
  'GET /site': consultarSitePublico,
  'GET /site/manifest.webmanifest': consultarManifestDoSite,
  'GET /site/pagina': consultarPaginaDoSite,
  'GET /site/marca/:arquivo': consultarArquivoDeMarca,
  'GET /horarios': consultarHorariosLivres,
  'POST /agendamentos': incluirAgendamento,
  'GET /agendamentos': listarMeusAgendamentos,
  'POST /agendamentos/:codigo/cancelar': cancelarMeuAgendamento,
  'GET /agendamentos/:codigo': consultarStatusDoAgendamento,
  'POST /push/inscricoes': inscreverClienteNoPush,
  'POST /cliente/entrar': entrarComGoogle,
  'GET /cliente/perfil': consultarPerfil,
  'POST /cliente/sair': sairDaConta,
  'POST /auth/login': entrarNoPainel,
  'GET /auth/sessao': consultarSessao,
  'POST /auth/logout': sairDoPainel,
  'POST /auth/senha': trocarSenha,
  'PUT /auth/tema': trocarTema,
  'GET /painel/agenda': consultarAgendaDoPainel,
  'POST /painel/push/inscricoes': inscreverEquipeNoPush,
  'POST /painel/agendamentos': agendarPelaEquipe,
  'POST /painel/agendamentos/:codigo/acao': agirNoAgendamento,
  'GET /painel/clientes': consultarClientes,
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
  'POST /painel/assinatura/solicitacao': solicitarPlano,
  'DELETE /painel/assinatura/solicitacao': cancelarSolicitacao,
  'GET /painel/equipe': consultarEquipe,
  'POST /painel/equipe': incluirMembro,
  'PUT /painel/equipe/:id': editarMembro,
  'POST /painel/equipe/:id/senha': redefinirSenhaDoMembro,
  'GET /painel/equipe/:id/estatisticas': consultarEstatisticasDoMembro,
  'GET /painel/perfil/estatisticas': consultarMinhasEstatisticas,
}
