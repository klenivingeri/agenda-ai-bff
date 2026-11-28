#!/usr/bin/env bash
# Faz uma cópia (pg_dump) do banco `agenda` pela VM e a guarda comprimida na SUA máquina, fora do repositório.
# Uso: bash scripts/backupDoBanco.sh
# Variáveis: VM_DESTINO (padrão ubuntu@201.23.75.18), VM_CHAVE (padrão ~/.ssh/id_rsa_magalu) e
#            PASTA_DE_BACKUPS (padrão ~/backups-agenda-ai).
# A cópia tem dados de clientes (telefones cifrados, mas ainda assim): não coloque a pasta no git nem em lugar público.
set -euo pipefail

DESTINO="${VM_DESTINO:-ubuntu@201.23.75.18}"
CHAVE="${VM_CHAVE:-$HOME/.ssh/id_rsa_magalu}"
PASTA="${PASTA_DE_BACKUPS:-$HOME/backups-agenda-ai}"
ARQUIVO="$PASTA/agenda-$(date +%Y-%m-%d_%H%M).sql.gz"

mkdir -p "$PASTA"
echo "==> Copiando o banco pela VM para $ARQUIVO"
# O comando roda na VM com as variáveis de /etc/agenda-ai.env (a senha do banco nunca passa pela sua máquina nem pelo histórico).
ssh -i "$CHAVE" -o BatchMode=yes "$DESTINO" 'sudo bash -s' <<'REMOTO' | gzip > "$ARQUIVO"
set -a
. /etc/agenda-ai.env
set +a
pg_dump --no-owner "$DATABASE_URL"
REMOTO

# Conferência: um backup válido tem os CREATE TABLE e os COPY de dados.
TABELAS=$(gzip -dc "$ARQUIVO" | grep -c '^CREATE TABLE' || true)
if [ "$TABELAS" -lt 11 ]; then
  echo "Backup suspeito: só $TABELAS tabelas no arquivo (esperado: 11). Apagando $ARQUIVO." >&2
  rm -f "$ARQUIVO"
  exit 1
fi
echo "Pronto: $TABELAS tabelas, $(du -h "$ARQUIVO" | cut -f1)."
