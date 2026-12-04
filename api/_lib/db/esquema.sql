-- Esquema do PostgreSQL. Idempotente: pode rodar quantas vezes quiser (`npm run db:aplicar`).
-- Toda tabela de dados tem `tenant`, e toda consulta o filtra (GUIDELINES.md, 6). Os `UNIQUE` protegem regras de negócio;
-- os demais índices aceleram as consultas filtradas por tenant.
--
-- Os ids são o texto hexadecimal de 24 caracteres da classe ObjectId do projeto (`models/objectId.ts`); os services usam a
-- mesma classe, então as referências (categoriaId, barbeiroId, clienteId...) são o mesmo texto nas duas pontas.
-- Estruturas aninhadas que nunca são consultadas por dentro (horários, folgas, perguntas, respostas) ficam em JSONB.

-- Vários statements numa só chamada rodam numa única transação, então esta trava vale até o fim do script. Sem ela, duas
-- execuções ao mesmo tempo (dois deploys, ou testes em paralelo) brigam no `CREATE TABLE IF NOT EXISTS` e uma falha com
-- "duplicate key value violates unique constraint pg_type_typname_nsp_index". O número é arbitrário, só precisa ser fixo.
SELECT pg_advisory_xact_lock(7305101);

CREATE TABLE IF NOT EXISTS barbearias (
  id text PRIMARY KEY,
  tenant text NOT NULL UNIQUE CHECK (tenant <> ''),
  nome text NOT NULL CHECK (nome <> ''),
  ativa boolean NOT NULL,
  criado_em timestamptz NOT NULL,
  google_client_id text,
  vapid_public_key text,
  vapid_privada_cifrada text,
  assinatura jsonb,
  solicitacao_de_plano jsonb, -- sem uso desde a assinatura pelo Mercado Pago; fica para não quebrar o painel antigo até ser atualizado
  na_vitrine boolean NOT NULL DEFAULT false
);
ALTER TABLE barbearias ADD COLUMN IF NOT EXISTS na_vitrine boolean NOT NULL DEFAULT false;

-- Um host abre uma única barbearia: a chave primária protege a resolução do tenant pelo Host.
CREATE TABLE IF NOT EXISTS barbearia_dominios (
  dominio text PRIMARY KEY CHECK (dominio <> ''),
  tenant text NOT NULL REFERENCES barbearias (tenant) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS barbearia_dominios_tenant ON barbearia_dominios (tenant);

-- Um documento de configuração por tenant. Os campos viajam juntos e nunca são filtrados, então ficam em JSONB.
CREATE TABLE IF NOT EXISTS configuracoes (
  id text PRIMARY KEY,
  tenant text NOT NULL UNIQUE,
  conteudo jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS categorias (
  id text PRIMARY KEY,
  tenant text NOT NULL,
  nome text NOT NULL CHECK (nome <> ''),
  ordem integer NOT NULL,
  subcategorias text[] NOT NULL DEFAULT '{}',
  ativa boolean NOT NULL,
  UNIQUE (tenant, nome)
);
CREATE INDEX IF NOT EXISTS categorias_listagem ON categorias (tenant, ativa, ordem);

CREATE TABLE IF NOT EXISTS servicos (
  id text PRIMARY KEY,
  tenant text NOT NULL,
  categoria_id text NOT NULL,
  subcategoria text,
  nome text NOT NULL CHECK (nome <> ''),
  descricao text NOT NULL,
  preco double precision NOT NULL CHECK (preco >= 0),
  duracao_base_min integer NOT NULL CHECK (duracao_base_min >= 0),
  ordem integer NOT NULL,
  ativo boolean NOT NULL,
  restricao_combinacao text[] NOT NULL DEFAULT '{}',
  perguntas jsonb NOT NULL DEFAULT '[]',
  UNIQUE (tenant, categoria_id, nome)
);
CREATE INDEX IF NOT EXISTS servicos_listagem ON servicos (tenant, ativo, ordem);

CREATE TABLE IF NOT EXISTS equipe (
  id text PRIMARY KEY,
  tenant text NOT NULL,
  nome text NOT NULL CHECK (nome <> ''),
  email text NOT NULL CHECK (email <> ''),
  google_sub text,
  papel text NOT NULL,
  ativo boolean NOT NULL,
  atende boolean NOT NULL,
  horarios jsonb NOT NULL DEFAULT '[]',
  folgas jsonb NOT NULL DEFAULT '[]',
  permissoes jsonb NOT NULL,
  cor_do_painel text,
  criado_em timestamptz NOT NULL,
  UNIQUE (tenant, email)
);
-- Bancos criados antes do login só pelo Google: troca a senha pelo identificador da conta Google.
ALTER TABLE equipe DROP COLUMN IF EXISTS senha_hash;
ALTER TABLE equipe ADD COLUMN IF NOT EXISTS google_sub text;
-- Aceite dos Termos de uso pelo admin (shared/termos.ts): a versão aceita e quando.
ALTER TABLE equipe ADD COLUMN IF NOT EXISTS termos_versao text;
ALTER TABLE equipe ADD COLUMN IF NOT EXISTS termos_aceitos_em timestamptz;
CREATE INDEX IF NOT EXISTS equipe_barbeiros ON equipe (tenant, ativo, atende);

-- `inicio` e `fim` repetem o menor início e o maior fim dos blocos: servem só para filtrar por período no banco.
-- O corte exato por bloco é feito no código (`ocupacoesDosAgendamentos`), igual no fake dos testes.
CREATE TABLE IF NOT EXISTS agendamentos (
  id text PRIMARY KEY,
  tenant text NOT NULL,
  codigo text NOT NULL CHECK (codigo <> ''),
  cliente_id text NOT NULL,
  status text NOT NULL,
  duracao_min integer NOT NULL CHECK (duracao_min >= 0),
  preco double precision NOT NULL CHECK (preco >= 0),
  criado_em timestamptz NOT NULL,
  inicio timestamptz NOT NULL,
  fim timestamptz NOT NULL CHECK (fim >= inicio),
  blocos jsonb NOT NULL,
  CONSTRAINT agendamentos_codigo_unico UNIQUE (tenant, codigo)
);
-- Horário bloqueado pela equipe (emergência): ocupa a agenda do barbeiro, sem cliente e fora das estatísticas.
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS bloqueio boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS agendamentos_periodo ON agendamentos (tenant, inicio, fim);
CREATE INDEX IF NOT EXISTS agendamentos_cliente ON agendamentos (tenant, cliente_id, criado_em DESC);
CREATE INDEX IF NOT EXISTS agendamentos_pendentes ON agendamentos (tenant, status, criado_em);

CREATE TABLE IF NOT EXISTS clientes (
  id text PRIMARY KEY,
  tenant text NOT NULL,
  cliente_id text NOT NULL,
  nome text NOT NULL,
  telefone_cifrado text NOT NULL,
  criado_em timestamptz NOT NULL,
  UNIQUE (tenant, cliente_id)
);

-- E-mail do cliente cadastrado pela equipe (opcional), cifrado como o telefone.
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS email_cifrado text;

-- Conta Google do cliente: o `sub` (estável, não muda com o e-mail) acha o cadastro; o e-mail é só dado cifrado.
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS google_sub text;
CREATE UNIQUE INDEX IF NOT EXISTS clientes_google_sub ON clientes (tenant, google_sub) WHERE google_sub IS NOT NULL;

-- Um resumo por mês e tenant; o fechamento grava só se o mês ainda não existe.
CREATE TABLE IF NOT EXISTS estatisticas_mensais (
  id text PRIMARY KEY,
  tenant text NOT NULL,
  mes text NOT NULL CHECK (mes ~ '^[0-9]{4}-[0-9]{2}$'),
  servicos jsonb NOT NULL,
  fechado_em timestamptz NOT NULL,
  UNIQUE (tenant, mes)
);

-- Um registro por aparelho; reinscrever o mesmo aparelho só atualiza o dono e as chaves.
CREATE TABLE IF NOT EXISTS inscricoes_push (
  id text PRIMARY KEY,
  tenant text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('CLIENTE', 'EQUIPE')),
  dono_id text NOT NULL,
  endpoint text NOT NULL,
  chave_p256dh text NOT NULL,
  chave_auth text NOT NULL,
  criado_em timestamptz NOT NULL,
  UNIQUE (tenant, endpoint)
);
CREATE INDEX IF NOT EXISTS inscricoes_push_dono ON inscricoes_push (tenant, tipo, dono_id);

-- Valores do sistema inteiro, gravados pelo painel do dono. Ids: 'valores' (padrão da assinatura), 'mercadopago' (planos e links de checkout) e 'eniv'.
CREATE TABLE IF NOT EXISTS sistema (
  id text PRIMARY KEY,
  conteudo jsonb NOT NULL
);

-- A confirmação de contato acabou (o login com Google a substituiu): agendamentos que esperavam por ela passam a confirmados.
UPDATE agendamentos SET status = 'CONFIRMED' WHERE status = 'AWAITING_CONTACT';
ALTER TABLE clientes DROP COLUMN IF EXISTS contato_confirmado_em;
ALTER TABLE clientes DROP COLUMN IF EXISTS contato_confirmado_por;

-- Pendências e contagem de ativos olham só o futuro (`fim > agora`) de um tenant: o índice de período (tenant, inicio, fim) não serve a esse filtro.
CREATE INDEX IF NOT EXISTS agendamentos_fim ON agendamentos (tenant, fim);

-- Só os status que o código conhece. `NOT VALID` não revisa as linhas antigas (o esquema não pode falhar num banco com sobra de dado), mas barra toda gravação nova fora da lista.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'agendamentos_status_valido') THEN
    ALTER TABLE agendamentos ADD CONSTRAINT agendamentos_status_valido
      CHECK (status IN ('PENDING_APPROVAL', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW')) NOT VALID;
  END IF;
END $$;

-- Índice cego do telefone (HMAC; ver `hashDoTelefone`): a equipe acha o cliente pelo telefone sem decifrar a tabela inteira.
-- Linhas sem o valor (anteriores a ele, ou sem telefone) entram em toda busca como candidatas, então o preenchimento (`npm run clientes:telefone-hash`) pode vir depois do deploy.
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS telefone_hash text;
CREATE INDEX IF NOT EXISTS clientes_telefone_hash ON clientes (tenant, telefone_hash) WHERE telefone_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS clientes_sem_telefone_hash ON clientes (tenant) WHERE telefone_hash IS NULL;

-- Ordem alfabética do painel de clientes igual à do português (acentos e caixa), como o `localeCompare('pt-BR')` que o painel usava.
-- Collation do próprio banco, criada aqui: se o PostgreSQL não tiver ICU, o esquema falha no deploy, não numa tela.
CREATE COLLATION IF NOT EXISTS nome_ptbr (provider = icu, locale = 'pt-BR');

-- Preço em `numeric(10,2)`: dinheiro não pode carregar o erro de arredondamento do ponto flutuante. O código segue lendo e gravando `number`
-- (o `pg` devolve texto, convertido nos mapeadores). Troca só uma vez: a checagem evita travar a tabela a cada execução do esquema.
DO $$
BEGIN
  IF (SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'servicos' AND column_name = 'preco') <> 'numeric' THEN
    ALTER TABLE servicos ALTER COLUMN preco TYPE numeric(10, 2) USING round(preco::numeric, 2);
  END IF;
  IF (SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'agendamentos' AND column_name = 'preco') <> 'numeric' THEN
    ALTER TABLE agendamentos ALTER COLUMN preco TYPE numeric(10, 2) USING round(preco::numeric, 2);
  END IF;
END $$;
