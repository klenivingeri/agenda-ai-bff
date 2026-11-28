import type { Pool } from 'pg'
import { foiChaveDuplicada, type ExecutorDeSql } from '../../db/pool.ts'
import type { BarbeariaDoc } from '../../models/documentos.ts'
import type { RepositorioBarbearias } from '../contratos.ts'
import { emTransacao, linhasAfetadas } from './apoio.ts'
import { barbeariaDeLinha, emJson, type LinhaBarbearia } from './mapeadores.ts'

/** Os hosts ficam numa tabela própria (a chave primária é a regra "um host, uma barbearia") e voltam agrupados no documento. */
const SELECIONAR_BARBEARIA = `
  SELECT b.*, ARRAY(SELECT d.dominio FROM barbearia_dominios d WHERE d.tenant = b.tenant ORDER BY d.dominio) AS dominios
  FROM barbearias b`

const INSERIR_BARBEARIA = `
  INSERT INTO barbearias (id, tenant, nome, ativa, criado_em, google_client_id, vapid_public_key, vapid_privada_cifrada, assinatura, solicitacao_de_plano)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb)`

export class PostgresRepositorioBarbearias implements RepositorioBarbearias {
  private readonly pool: Pool
  constructor(pool: Pool) {
    this.pool = pool
  }

  async buscarAtiva(tenant: string): Promise<BarbeariaDoc | null> {
    const { rows } = await this.pool.query<LinhaBarbearia>(`${SELECIONAR_BARBEARIA} WHERE b.tenant = $1 AND b.ativa`, [tenant])
    return rows[0] ? barbeariaDeLinha(rows[0]) : null
  }

  async buscarAtivaPorDominio(dominio: string): Promise<BarbeariaDoc | null> {
    const filtro = 'WHERE b.ativa AND b.tenant = (SELECT tenant FROM barbearia_dominios WHERE dominio = $1)'
    const { rows } = await this.pool.query<LinhaBarbearia>(`${SELECIONAR_BARBEARIA} ${filtro}`, [dominio])
    return rows[0] ? barbeariaDeLinha(rows[0]) : null
  }

  async listarDaVitrine(): Promise<BarbeariaDoc[]> {
    const { rows } = await this.pool.query<LinhaBarbearia>(`${SELECIONAR_BARBEARIA} WHERE b.ativa AND b.na_vitrine ORDER BY b.nome`)
    return rows.map(barbeariaDeLinha)
  }

  async criar(barbearia: BarbeariaDoc): Promise<void> {
    await emTransacao(this.pool, async (conexao) => {
      await conexao.query(INSERIR_BARBEARIA, valoresDaBarbearia(barbearia))
      await conexao.query('INSERT INTO barbearia_dominios (dominio, tenant) SELECT unnest($1::text[]), $2', [barbearia.dominios ?? [], barbearia.tenant])
    })
  }

  async adicionarDominio(tenant: string, dominio: string): Promise<boolean> {
    const existe = await this.pool.query('SELECT 1 FROM barbearias WHERE tenant = $1', [tenant])
    if (linhasAfetadas(existe) === 0) return false
    await inserirDominioNovo(this.pool, tenant, dominio)
    return true
  }

  async solicitarPlano(tenant: string, funcionarios: number, em: Date): Promise<boolean> {
    const resultado = await this.pool.query('UPDATE barbearias SET solicitacao_de_plano = $2::jsonb WHERE tenant = $1', [tenant, emJson({ funcionarios, em })])
    return linhasAfetadas(resultado) === 1
  }

  async cancelarSolicitacaoDePlano(tenant: string): Promise<boolean> {
    const resultado = await this.pool.query('UPDATE barbearias SET solicitacao_de_plano = NULL WHERE tenant = $1', [tenant])
    return linhasAfetadas(resultado) === 1
  }

  /** Só grava se ainda não há chave pública: trocá-la invalidaria as inscrições de push já feitas. */
  async gravarChavesVapidSeAusentes(tenant: string, publica: string, privadaCifrada: string): Promise<boolean> {
    const sql = 'UPDATE barbearias SET vapid_public_key = $2, vapid_privada_cifrada = $3 WHERE tenant = $1 AND vapid_public_key IS NULL'
    return linhasAfetadas(await this.pool.query(sql, [tenant, publica, privadaCifrada])) === 1
  }
}

function valoresDaBarbearia(barbearia: BarbeariaDoc): unknown[] {
  const { _id, tenant, nome, ativa, criadoEm, googleClientId, vapidPublicKey, vapidPrivadaCifrada, assinatura, solicitacaoDePlano } = barbearia
  const jsonOuNulo = (valor: unknown): string | null => (valor === undefined ? null : emJson(valor))
  return [_id.toHexString(), tenant, nome, ativa, criadoEm, googleClientId ?? null, vapidPublicKey ?? null, vapidPrivadaCifrada ?? null, jsonOuNulo(assinatura), jsonOuNulo(solicitacaoDePlano)]
}

/** Repetir o host na mesma barbearia não faz nada (idempotente); em outra barbearia é erro. */
async function inserirDominioNovo(executor: ExecutorDeSql, tenant: string, dominio: string): Promise<void> {
  try {
    await executor.query('INSERT INTO barbearia_dominios (dominio, tenant) VALUES ($1, $2)', [dominio, tenant])
  } catch (erro) {
    if (!foiChaveDuplicada(erro)) throw erro
    const dono = await executor.query<{ tenant: string }>('SELECT tenant FROM barbearia_dominios WHERE dominio = $1', [dominio])
    if (dono.rows[0]?.tenant === tenant) return
    throw new Error(`Domínio ${JSON.stringify(dominio)} já pertence a outra barbearia (tenant recebido: ${JSON.stringify(tenant)}). Esperado: um host ainda não cadastrado.`, { cause: erro })
  }
}
