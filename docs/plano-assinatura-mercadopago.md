# Plano: assinatura do Mercado Pago por barbearia

Documento para retomar o trabalho depois de um `/clear`. Descreve de onde partimos, os problemas que encontramos, por que a solução escolhida resolve cada um e o passo a passo da implementação.

## 1. Contexto

O Eniv é multi-cliente: um código, um servidor, um tenant por host (`barberhouse.eniv.com.br`, `casa.com.br`...). A cobrança era por Pix manual. Decidimos trocar por **assinatura mensal do Mercado Pago**, só mensal, com 5 planos:

| Plano | Funcionários (fora o admin) | Valor/mês |
|---|---|---|
| Simples | 0 (1 pessoa) | R$ 17,90 |
| Equipe | 1 (2 pessoas) | R$ 37,90 |
| Time | 2 (3 pessoas) | R$ 57,90 |
| Casa | 3 (4 pessoas) | R$ 77,90 |
| Estúdio | ilimitado (5+), `999` | R$ 100,00 |

Valores 1 a 4: admin R$ 17,90 + R$ 20,00 por funcionário (a confirmar com o dono). Estúdio é fixo.

## 2. Estado atual (já feito)

Migração de código concluída nos dois repositórios (`agenda-ai-client` e `agenda-ai-painel`), testes verdes, nada commitado:

- Pix removido. `AssinaturaDoc.mercadoPago = { preapprovalId, status }`; `validaAte` = dia anterior à próxima cobrança.
- BFF: `services/mercadoPago.ts` (cliente da API), `services/assinaturaMercadoPago.ts` (`vincularAssinatura`, `receberNotificacao`), rotas `POST /painel/assinatura/vinculo` e `POST /mercadopago/webhook`.
- Front: página Assinatura com 5 planos, página `/painel/assinatura/retorno`.
- Painel do dono: botão "Planos Mercado Pago > Sincronizar" cria os planos no MP e grava `sistema.mercadopago = { planos: [{ funcionarios, planoId, checkoutUrl }] }`.
- Conta do Mercado Pago: 5 planos ativos "Eniv - Simples/Equipe/Time/Casa/Estúdio" (ids começam em 080ebc36, aa7b05af, 44ec75d6, ed91088c, 20cc8ec8). Os demais estão cancelados (o MP não apaga plano).
- Token em `COOKIE_SECRET_MERCADOPAGO` (hoje `TEST-`).

## 3. Problemas encontrados e por que enfrentá-los

### 3.1 O `back_url` do plano é fixo (e estava com o host da BarberHouse)
O link de checkout do plano (`init_point`) é igual para todos e o `back_url` é um só por plano. Deixei `https://barberhouse.eniv.com.br/...` como default, o que é errado: BarberHouse é só um cliente. Qualquer outra barbearia voltaria para o host dela errado, sem sessão, e o vínculo falharia.
**Por que enfrentar:** sem isso, só a primeira barbearia consegue assinar.

### 3.2 Link fixo não identifica quem assinou
O Mercado Pago avisa o webhook com o id da assinatura, mas num plano de link fixo nada diz de qual barbearia ela é. Hoje a identificação depende da volta do navegador + sessão logada. Se o cliente pagar e fechar a aba, o webhook não sabe a quem liberar.
**Por que enfrentar:** cobrança sem identificação segura é o risco central. Pagar e não ganhar o plano é o pior defeito possível.

### 3.3 Não dá passar tenant na chamada do link
Pesquisa na documentação: não há parâmetro de redirecionamento nem de referência no link do plano. O "Site de redirecionamento" do painel é o `back_url` do próprio plano. Em `POST /preapproval` (assinatura por cliente) existem `back_url` e `external_reference` próprios.
**Por que enfrentar:** é a única forma documentada de levar o tenant para dentro do Mercado Pago e recebê-lo de volta.

### 3.4 Planos duplicados e caros de manter
O MP não apaga plano; só cancela. A listagem atrasa logo após escrever e já criou duplicata. Cada mudança de preço exige sincronizar plano a plano.
**Por que enfrentar:** plano no MP só serve para link fixo. Com assinatura por barbearia ele vira peso morto.

### 3.5 Troca de plano e cobrança dupla
Trocar de plano criando outra assinatura sem cancelar a antiga cobraria duas vezes.
**Por que enfrentar:** cobrar duas vezes é o erro que mais gera estorno e perda de confiança.

### 3.6 Acesso depende do que o MP informa
Webhook pode atrasar ou se perder.
**Por que enfrentar:** o acesso do cliente não pode ficar travado por falha de entrega. Precisa de caminho de reconciliação.

## 4. Decisão: assinatura criada por barbearia (modelo de mercado)

É o padrão dos SaaS (Stripe, Mercado Pago, Paddle, Asaas):

1. A **tabela de planos fica no nosso código** (nome, limite, preço). O provedor só cobra.
2. **Cada barbearia tem a própria assinatura** no Mercado Pago, criada na hora do checkout, ligada à conta por `external_reference` (tenant + plano).
3. **O webhook é a fonte da verdade.** A volta do navegador só mostra mensagem.
4. **Troca de plano atualiza a mesma assinatura** (muda o valor), sem checkout novo e sem cobrança dupla.
5. O acesso lê só o `validaAte` do nosso banco; o MP é consultado apenas quando algo muda.

Como resolve cada problema:

| Problema | Como resolve |
|---|---|
| 3.1 `back_url` fixo | Cada assinatura nasce com o `back_url` do host da barbearia. Sem host fixo no código nem no MP. |
| 3.2 Identificação | O `external_reference` volta na consulta da assinatura. Webhook e retorno ativam o tenant certo, mesmo sem navegador. |
| 3.3 Tenant no link | A criação por `POST /preapproval` aceita `external_reference` e `back_url`. |
| 3.4 Planos no MP | Não são mais usados. Preço muda no nosso código/painel e vale para novas assinaturas. |
| 3.5 Troca de plano | `PUT /preapproval/{id}` com novo valor; fallback: criar nova e cancelar a antiga só depois da nova autorizada. |
| 3.6 Reconciliação | Conferência pontual (ver 5.5) quando `validaAte` venceu ou o status está pendente. |

Alternativa descartada: voltar a "produto" com controle próprio (como era o Pix). Perde cobrança recorrente automática, aumenta inadimplência e obriga a reconstruir renovação e aviso de vencimento. Só voltaria a ser opção se abrirmos mão da recorrência.

## 5. Implementação (passos)

### 5.1 Cliente da API do MP (`api/_lib/services/mercadoPago.ts`)
- Adicionar `criarAssinatura({ reason, valorCentavos, backUrl, externalReference, payerEmail })` → `{ id, initPoint }` (`POST /preapproval`, `status: 'pending'`, `auto_recurring` mensal em BRL).
- Adicionar `atualizarValor(id, valorCentavos)` (`PUT /preapproval/{id}`).
- `buscarAssinatura` passa a devolver também `externalReference` e `payerEmail`.
- Manter as regras atuais: 404→null, outras falhas→`ErroHttp 502`, token nunca em mensagem, ids codificados.
- Atualizar o fake nos testes.

### 5.2 `external_reference`
- Formato: `<tenant>:<funcionarios>` (ex.: `barberhouse:1`). Funções puras `montarReferencia` / `lerReferencia` com validação estrita; referência inválida é ignorada (outro sistema na mesma conta).
- O plano vem da referência, não mais de `sistema.mercadopago`.

### 5.3 Rota para assinar (`POST /painel/assinatura/iniciar`)
- Só admin, tenant da sessão. Corpo: `{ funcionarios }` validado contra `PLANOS_DA_ASSINATURA`; recusar se menor que os funcionários ativos.
- `backUrl` = host da requisição da barbearia + `/painel/assinatura/retorno`.
- Se a barbearia já tem assinatura `authorized`: atualizar o valor da mesma (5.4). Senão: criar e devolver `{ checkoutUrl }`.
- `payerEmail` = e-mail do admin logado.
- Front: o botão "Assinar" deixa de ser `<a href>`; chama a rota e redireciona para `checkoutUrl`.

### 5.4 Troca de plano
- `PUT /preapproval/{id}` com o novo valor; gravar `funcionariosPermitidos` na hora (libera as vagas já). Valor novo vale na próxima cobrança.
- Downgrade bloqueado se houver mais funcionários ativos que o novo plano.
- Fallback se o MP recusar a atualização: criar nova assinatura e cancelar a antiga só quando a nova estiver autorizada (lógica atual de `vincularAssinatura`).

### 5.5 Webhook e retorno
- `receberNotificacao`: achar a barbearia pelo `external_reference` (ou por `preapprovalId` já gravado), consultar o MP, gravar `validaAte`, status e `funcionariosPermitidos`. Remover a busca "ignora quem nenhuma barbearia usa" onde a referência já identifica.
- Página `/painel/assinatura/retorno`: consulta e confirma; não é mais o único caminho de ativação.
- Conferência pontual: ao abrir a página Assinatura, se `validaAte` venceu ou status pendente, consultar o MP uma vez e atualizar. Quem está em dia nunca dispara consulta.
- Idempotência: repetir webhook ou retorno não pode mudar o resultado.

### 5.6 Remoções
- Painel do dono: tela "Planos Mercado Pago", `sincronizarPlanos`, `checkoutDosPlanos.ts`, `BACK_URL_PADRAO`, `MERCADOPAGO_BACK_URL`, rotas `/api/mercadopago/planos`.
- BFF: leitura de `sistema.mercadopago` (`lerCobranca().planos`), `PlanoDoMercadoPago`, `checkoutUrl` em `PlanoParaAssinarDto`.
- Manter `valores` (admin R$ e R$/funcionário) em `sistema` e em Configurações do painel.
- Cancelar no MP os 5 planos "Eniv - …" ativos (só depois de aprovado pelo dono).

### 5.7 Testes
- Unitários: referência (válida/inválida), criação e atualização com FakeMercadoPago, rota iniciar (admin, plano inválido, downgrade bloqueado, já assinante), webhook por referência, webhook repetido, retorno, reconciliação.
- Rodar: `npm run lint`, `npm run typecheck`, `npm test` (Windows: terminal em `C:\Projetos\...` maiúsculo), painel `node --test`.

### 5.8 Etapa 2 (depois)
- Carência em cobrança que falhou (hoje o acesso vai até `validaAte` e bloqueia).
- Botão "cancelar assinatura" na tela e e-mails de aviso de cobrança.

## 6. Riscos e pontos a validar com o Mercado Pago

1. **`payer_email`**: a criação exige o e-mail do pagador. Se for diferente da conta de quem paga, o checkout pode recusar. Maior risco; só se confirma com chamada real.
2. **Assinatura sem plano e sem cartão (`pending`)** deve devolver `init_point`. Documentado, mas não testado.
3. **Atualizar valor de assinatura autorizada**: documentado como possível, comportamento exato só numa chamada real. Há o fallback do 5.4.
4. **Token**: o atual é `TEST-`; checkout de teste exige usuários de teste do MP. O teste final precisa do token de produção.
5. **Sem rateio**: o valor novo só cobra na próxima data. Decisão: liberar as vagas na hora e aceitar a diferença de um ciclo.

## 7. Pendências do dono (fora do código)

- Deploy: `bash scripts/implantar.sh`.
- `COOKIE_SECRET_MERCADOPAGO` em `/etc/agenda-ai.env` (token de produção).
- Registrar o webhook `https://barberhouse.eniv.com.br/api/mercadopago/webhook` no painel do MP. Ele serve a todas as barbearias, pois o tenant vem na consulta, não na URL.
- Confirmar os preços 1 a 4 (17,90 / 37,90 / 57,90 / 77,90).
- Reiniciar o `npm run api:dev` após as mudanças (não tem `--watch`): o erro "Cannot read properties of undefined (reading 'map')" na página Assinatura veio de um BFF antigo respondendo sem `planos`.

## 8. Regras do projeto a respeitar

Funções com até 20 linhas, arquivos com menos de 500, profundidade até 2 (erros de lint). Comentários em português. Sem dependência nova. Painel importa código do client por caminho relativo. Tenant sempre vem da sessão ou do host, nunca do corpo da requisição.
