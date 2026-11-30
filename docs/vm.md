# Servidor na VM (Magalu Cloud) com PostgreSQL

Tudo roda numa VM: o BFF, o front e a página com a marca da barbearia, num processo Node só (`server/producao.ts`). O Caddy
fica na frente cuidando de HTTPS. O banco é o PostgreSQL gerenciado da Magalu, que só tem **IP privado**: por isso a VM
precisa estar **na mesma região** dele.

```
navegador ──HTTPS──> Caddy (80/443) ──> Node (127.0.0.1:3000) ──IP privado──> PostgreSQL
```

O tenant continua sendo o host. O Caddy repassa o `Host` original, então nada muda nas regras de negócio.

## 1. Preparar a VM (uma vez)

- Ubuntu na região do banco, com **IP público reservado** (se a VM for recriada e o IP mudar, os domínios deixam de apontar).
- Firewall: liberar só 80 e 443 para todos; SSH (22) só do seu IP. A porta 3000 **não** é aberta (o Node ouve só em 127.0.0.1).
- Node 22.18 ou mais novo (o servidor roda o `.ts` direto). Caddy pelo repositório oficial dele.
- Usuário sem privilégios para rodar o app: `sudo useradd --system --home /opt/agenda-ai --shell /usr/sbin/nologin agenda`.

## 2. Banco

No `psql` da VM (ver "Como conectar" na documentação da Magalu), com o usuário administrador da instância:

```sql
CREATE USER agenda WITH PASSWORD '<gere uma senha longa>';
CREATE DATABASE agenda OWNER agenda;
```

Um banco e um usuário por projeto: a instância é compartilhada (`mini-apps`), e o usuário `agenda` só enxerga o banco `agenda`.
Aplique o esquema com `npm run db:aplicar` (precisa de `DATABASE_URL` no ambiente).

## 3. Variáveis de ambiente

Crie `/etc/agenda-ai.env` (dono root, permissão 600). **A senha mora só aqui**, nunca no código nem no chat:

```
DATABASE_URL=postgres://agenda:<senha>@<ip_privado_do_banco>:5432/agenda
SESSION_SECRET=<32 bytes em hex>
DATA_ENCRYPTION_KEY=<32 bytes em hex>
GOOGLE_CLIENT_ID=...
PORT=3000
HOST=127.0.0.1
```

Use os **mesmos** `SESSION_SECRET` e `DATA_ENCRYPTION_KEY` de hoje: trocar o primeiro desloga todo mundo, e trocar o segundo
torna os telefones já gravados ilegíveis. Se o banco exigir TLS, acrescente `?sslmode=require` na URL.

## 4. Serviço (systemd)

`/etc/systemd/system/agenda-ai.service`:

```ini
[Unit]
Description=Agenda AI
After=network-online.target

[Service]
User=agenda
WorkingDirectory=/opt/agenda-ai
EnvironmentFile=/etc/agenda-ai.env
ExecStart=/usr/bin/node server/producao.ts
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=full

[Install]
WantedBy=multi-user.target
```

`sudo systemctl enable --now agenda-ai`. Logs: `journalctl -u agenda-ai -f`.

## 5. Caddy (HTTPS por domínio, sem cadastrar certificado à mão)

`/etc/caddy/Caddyfile`:

```
{
	on_demand_tls {
		ask http://127.0.0.1:3000/interno/dominio-valido
	}
}

https:// {
	tls {
		on_demand
	}
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
```

Na primeira visita a um domínio novo, o Caddy pergunta ao servidor se aquele host pertence a uma barbearia ativa
(`/interno/dominio-valido`, que só responde ao próprio Caddy). Se sim, emite o certificado na hora; se não, recusa.
Isso impede que alguém aponte um nome qualquer para o IP da VM e esgote a cota da Let's Encrypt.

## 6. Domínios das barbearias

1. `npm run tenant:dominio -- --tenant casa-do-joao --dominio casa-do-joao.seudominio.com.br`
2. No DNS do seu domínio, um registro curinga: `*.seudominio.com.br  A  <IP público da VM>` (feito uma vez).
3. Abrir o endereço. O certificado sai no primeiro acesso.

Domínio próprio de uma barbearia: ela aponta um registro `A` para o IP da VM e você roda o mesmo `tenant:dominio`.

## 7. Atualizar o app

Da sua máquina, na raiz do projeto: `bash scripts/implantar.sh` (envia o código, instala, compila e reinicia). Se o esquema mudou,
`bash scripts/implantar.sh --esquema` aplica o esquema antes de reiniciar (é idempotente). A VM não tem o `.git`: o código vai por
`tar` sobre SSH e os segredos ficam só em `/etc/agenda-ai.env`. O endereço e a chave saem de `VM_DESTINO` e `VM_CHAVE`.

## Backup

O backup diário da instância cobre o banco **inteiro** (todos os projetos que usam `mini-apps`) e a restauração também é da
instância toda. Teste uma restauração antes de confiar nela. Para uma cópia só deste projeto: `pg_dump` de dentro da VM.

## 8. Site lento, fora do ar ou sob ataque (passo a passo)

Entre na VM por SSH (`ssh -i <chave> <usuario>@<ip_da_vm>`) e siga na ordem. Pare assim que o site voltar.

1. **Ver se o serviço está vivo:** `sudo systemctl status agenda-ai` e `sudo systemctl status caddy`.
2. **Ver o que está acontecendo:** `journalctl -u agenda-ai -n 100 --no-pager` (erros) e `top` (CPU e memória; `q` sai).
3. **Reiniciar o app (resolve a maioria dos casos):** `sudo systemctl restart agenda-ai`. Leva poucos segundos; os dados
   ficam no banco, nada se perde. Os usuários continuam logados.
4. **Se continuar lento, reiniciar o Caddy:** `sudo systemctl restart caddy`.
5. **Se ainda assim travar, reiniciar a VM** pelo painel da Magalu Cloud (ou `sudo reboot`). O app e o Caddy sobem sozinhos.

### Suspeita de ataque (muitas requisições)

Veja se há um IP ou poucos IPs fazendo a maior parte das requisições. O limitador do app já responde `429` a quem passa do
limite (aparece no log do Caddy), então um ataque pequeno costuma ser barrado sozinho.

- **Bloquear um IP** (troque `1.2.3.4`): `sudo ufw deny from 1.2.3.4` (ou a regra equivalente no firewall da Magalu, no painel).
  Desbloquear: `sudo ufw delete deny from 1.2.3.4`.
- **Muitos IPs diferentes (ataque distribuído):** bloquear um por um não adianta. Ligue o **Cloudflare** na frente
  (precisa tratar o IP real no limitador e trancar o firewall da VM para só aceitar os IPs dele) ou aguarde o ataque passar.
  Enquanto isso, reiniciar o app (passo 3) devolve o serviço quando ele travar.
- **Conta subindo:** confira o tráfego de saída da VM no painel da Magalu e mantenha um alerta de gasto ligado.

### Depois

Anote a hora, o que viu no log e o que resolveu. Se o problema voltar sempre, os limites de requisições estão em
`server/limitador.ts` e o do corpo em `server/adaptador.ts`; dá para ajustar e publicar com `bash scripts/implantar.sh`.
