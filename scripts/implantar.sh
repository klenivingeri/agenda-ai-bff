#!/usr/bin/env bash
# Atualiza o app na VM da Magalu: envia o código do diretório atual (sem .env, .git nem node_modules), instala as dependências,
# compila e reinicia o serviço. Não mexe no /etc/agenda-ai.env (os segredos moram só na VM).
# Uso: bash scripts/implantar.sh            (rode da raiz do projeto)
#      bash scripts/implantar.sh --esquema   (aplica o esquema do banco antes de reiniciar; é idempotente)
# Variáveis: VM_DESTINO (padrão ubuntu@201.23.75.18) e VM_CHAVE (padrão ~/.ssh/id_rsa_magalu).
set -euo pipefail

DESTINO="${VM_DESTINO:-ubuntu@201.23.75.18}"
CHAVE="${VM_CHAVE:-$HOME/.ssh/id_rsa_magalu}"
APLICAR_ESQUEMA="${1:-}"
ssh_vm() { ssh -i "$CHAVE" -o BatchMode=yes "$DESTINO" "$@"; }

[ -f package.json ] || { echo "Rode da raiz do projeto (package.json não encontrado em $PWD)." >&2; exit 1; }
if [ -n "$APLICAR_ESQUEMA" ] && [ "$APLICAR_ESQUEMA" != "--esquema" ]; then
  echo "Argumento desconhecido: $APLICAR_ESQUEMA. Esperado: nenhum ou --esquema." >&2
  exit 1
fi

echo "==> Enviando o código para $DESTINO"
# Desempacota numa pasta de passagem e espelha com `rsync --delete`: arquivo removido do projeto some da VM também.
# `node_modules` e `dist` ficam de fora (são refeitos logo abaixo).
tar --exclude=node_modules --exclude=dist --exclude=.git --exclude='.env*' --exclude=coverage -czf - . \
  | ssh_vm 'rm -rf /tmp/agenda-ai-envio && mkdir /tmp/agenda-ai-envio && tar xzf - -C /tmp/agenda-ai-envio \
      && rsync -a --delete --exclude=node_modules --exclude=dist /tmp/agenda-ai-envio/ /opt/agenda-ai/ && rm -rf /tmp/agenda-ai-envio'

echo "==> Instalando dependências e compilando"
ssh_vm 'cd /opt/agenda-ai && npm ci --no-audit --no-fund --loglevel=error && npm run build >/dev/null'

if [ "$APLICAR_ESQUEMA" = "--esquema" ]; then
  echo "==> Aplicando o esquema do banco"
  ssh_vm "cd /opt/agenda-ai && sudo bash -c 'set -a; . /etc/agenda-ai.env; set +a; node scripts/aplicarEstrutura.ts'"
fi

echo "==> Reiniciando o serviço"
ssh_vm 'sudo systemctl restart agenda-ai && sleep 2 && systemctl is-active agenda-ai'
echo "Pronto."
