# Como o projeto funciona e como trabalhar nele

Guia do dia a dia: como as peças se encaixam, como ligar o banco, rodar o app e o painel na sua máquina e publicar na VM.
Os comandos abaixo foram testados. Rode todos no **Git Bash** (ou terminal do VS Code em Git Bash), a partir da raiz do projeto
`C:\Projetos\vite\AGENDA-AI\agenda-ai-client`, salvo quando disser outra pasta.

## 1. Visão geral

```
clientes ──HTTPS──> Caddy (VM, portas 80/443) ──> Node (VM, 127.0.0.1:3000) ──rede privada──> PostgreSQL (Magalu)
                         │                              │
                  certificado automático        app + API + páginas das barbearias
```

- **Uma VM** na Magalu Cloud (`mini-apps-vm`, IP público `201.23.75.18`, Ubuntu 24.04) roda tudo: o app e a API num processo Node
  (serviço `agenda-ai`) e o **Caddy** na frente, que cuida do HTTPS.
- **O banco** é o PostgreSQL gerenciado da Magalu (instância `mini-apps`). Ele só tem **IP privado**: só a VM o alcança. Da sua máquina
  você chega nele por um **túnel SSH** passando pela VM (seção 3).
- **Cada barbearia é um subdomínio**: `nome-da-barbearia.eniv.com.br`. O DNS (HostGator) tem um registro curinga `*.eniv.com.br` que
  aponta para a VM, então não precisa mexer no DNS a cada barbearia nova. O Caddy emite o certificado no primeiro acesso, **só** para
  endereços cadastrados no banco.
- **O tenant (a barbearia) é o endereço** que o cliente digitou. Hoje há uma barbearia real: **Barber House**, em
  `https://barberhouse.eniv.com.br`.
- **O painel do dono** (`agenda-ai-painel`) é outro projeto, que roda **só na sua máquina**. Ele cria e gerencia barbearias, assinaturas,
  Pix e quem entra em cada barbearia (pelo e-mail), e grava no mesmo banco.

## 2. O que fica onde

| O quê | Onde |
|---|---|
| Código do app e da API | `agenda-ai-client` (sua máquina) e uma cópia em `/opt/agenda-ai` na VM |
| Código do painel | `agenda-ai-painel` (só na sua máquina) |
| Segredos de desenvolvimento | `.env` do `agenda-ai-client` (fora do git) |
| Segredos de produção | `/etc/agenda-ai.env` na VM (só root lê). **Nunca** mande para o git nem cole no chat |
| Chave SSH da VM | `C:\Users\kleni\.ssh\id_rsa_magalu` (guarde uma cópia segura: sem ela você perde o acesso à VM) |
| Usuário e senha **admin** do banco | `MAGALU_DB_CLIENT_ID` e `MAGALU_DB_SECRET` no `.env`. O app não usa; servem para criar usuários e bancos |
| Domínio e DNS | HostGator, painel do cliente, Domínios, `eniv.com.br`, zona de DNS |
| Servidor e firewall | Console da Magalu: Virtual Machine `mini-apps-vm` e Grupo de Segurança Padrão (portas abertas: 22, 80 e 443) |

Os dois bancos que existem: `agenda` (o de verdade) e `agenda_teste` (só para os testes de integração).

## 3. Ligar o banco (túnel SSH)

Sempre que for rodar algo na sua máquina que usa o banco (o app em desenvolvimento, o painel, scripts como `tenant:criar`, os testes
de integração), abra o túnel **antes**, num terminal separado, e deixe-o aberto:

```bash
ssh -i ~/.ssh/id_rsa_magalu -N -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -L 5433:172.18.1.40:5432 ubuntu@201.23.75.18
```

- Ele não imprime nada: terminal "travado" é o normal, significa que o túnel está de pé.
- Enquanto estiver aberto, o banco responde em `localhost:5433`. É para lá que a `DATABASE_URL` do seu `.env` aponta.
- Para fechar: `Ctrl + C` nesse terminal. O túnel também cai se você fechar o terminal, desligar o PC ou perder a internet.
- Se aparecer `ECONNREFUSED 127.0.0.1:5433` em qualquer comando, o túnel está fechado: abra de novo.
- Se der `Address already in use`, já existe um túnel aberto (em outro terminal). Use o que já está aberto.

## 4. Rodar o app na sua máquina (desenvolvimento)

Precisa de **3 terminais**:

```bash
# Terminal 1: o túnel do banco (seção 3), deixe aberto

# Terminal 2: a API local (porta 3001)
npm run api:dev

# Terminal 3: o front (Vite)
npm run dev
```

Abra `http://localhost:5173`. O Vite repassa `/api` para a API local, e o tenant de desenvolvimento vem de `VITE_TENANT_ID` no `.env`
(hoje, `barber-house`).

> **Cuidado: o desenvolvimento usa o banco de verdade.** Pelo `.env`, `DATABASE_URL` aponta para o banco `agenda`, o mesmo da produção.
> Agendamentos, cancelamentos e alterações que você fizer no app local **aparecem para a Barber House de verdade**. Para mexer sem
> risco, troque o final da `DATABASE_URL` no `.env` para `/agenda_teste` (o banco dos testes), rode `npm run db:aplicar` e crie uma
> barbearia de teste (seção 8). Volte para `/agenda` quando quiser enxergar os dados reais.

Outros comandos úteis:

```bash
npm run typecheck     # confere os tipos
npm run lint          # regras de estilo do projeto
npm test              # testes unitários (não precisam de banco)
```

No Windows, abra o terminal com a letra do disco **maiúscula** (`C:\Projetos\...`). Com `c:\` o Vitest falha com "failed to find the
current suite". Testes de integração (contra o banco real, com o túnel aberto):

```bash
node --env-file=.env node_modules/vitest/vitest.mjs run api/_lib/repositories/postgres
```

Eles usam o banco `agenda_teste` e apagam só o que criaram.

## 5. Rodar o painel do dono

O painel é o projeto da pasta ao lado (`agenda-ai-painel`) e **lê o `.env` do `agenda-ai-client`**, então usa o mesmo banco.

```bash
# Terminal 1: o túnel do banco (seção 3), deixe aberto

# Terminal 2:
cd ../agenda-ai-painel
npm run dev
```

Abra `http://localhost:4000`. Daqui você cria barbearias, define assinatura e valores, muda a chave Pix, cadastra admins pelo e-mail, bloqueia
membros, edita domínios e planos do Mercado Pago.

- **Não tem login**: quem acessa a sua máquina acessa o painel. Ele só escuta em `127.0.0.1`. **Nunca** publique este painel na
  internet nem coloque na VM.
- **Ele mexe nos dados reais** (banco `agenda`), então o que você salvar vale para os clientes na hora.
- Se der erro de conexão, o túnel provavelmente está fechado.

## 6. Publicar na VM (subir uma atualização)

Antes de publicar, confira que está tudo certo e **commite** o que quer publicar:

```bash
npm run typecheck && npm run lint && npm test
```

Depois:

```bash
bash scripts/implantar.sh              # código novo, sem mudar o banco
bash scripts/implantar.sh --esquema    # use quando você mudou api/_lib/db/esquema.sql
```

**No PowerShell do Windows** o `bash` abre o WSL (que costuma estar sem distribuição e dá `execvpe(/bin/bash) failed`). Chame o Git Bash direto,
ou use um terminal "Git Bash" no VS Code:

```powershell
& "C:\Program Files\Git\bin\bash.exe" scripts/implantar.sh
& "C:\Program Files\Git\bin\bash.exe" scripts/implantar.sh --esquema
```

O que o script faz, em ordem: envia o código da sua pasta (sem `.env`, `.git` nem `node_modules`) e espelha em `/opt/agenda-ai`,
roda `npm ci` e `npm run build` na VM, aplica o esquema (só com `--esquema`) e reinicia o serviço. Termina com `active` e `Pronto.`.
Os segredos da VM **não** são tocados.

Confira depois de publicar (de qualquer lugar, não precisa de túnel):

```bash
curl https://barberhouse.eniv.com.br/api/saude        # deve responder {"ok":true}
```

**Voltar atrás** se uma versão der problema: volte o código ao commit bom e publique de novo.

```bash
git log --oneline            # ache o commit que funcionava
git checkout <commit>        # volta a pasta para ele
bash scripts/implantar.sh    # publica aquela versão
git checkout main            # volta ao normal na sua máquina
```

Se a mudança envolveu o esquema do banco, ela é **aditiva e idempotente** (`CREATE ... IF NOT EXISTS`): voltar o código não apaga
nada, mas colunas novas ficam no banco sem uso.

## 7. Entrar na VM e ver o que está acontecendo

```bash
ssh -i ~/.ssh/id_rsa_magalu ubuntu@201.23.75.18
```

Já dentro da VM:

```bash
sudo systemctl status agenda-ai          # o app está de pé?
sudo systemctl restart agenda-ai         # reiniciar o app
sudo journalctl -u agenda-ai -f          # log do app ao vivo (Ctrl+C sai)
sudo journalctl -u caddy -n 50           # log do Caddy (HTTPS e certificados)
sudo nano /etc/agenda-ai.env             # editar os segredos de produção (depois: sudo systemctl restart agenda-ai)
df -h /                                  # espaço em disco
```

Para sair: `exit`.

## 8. Cadastrar uma barbearia nova

**Jeito recomendado: pelo painel** (seção 5). "Nova barbearia" cria a barbearia, o admin (só o e-mail dele; ele entra com a conta Google, não há senha)
e a assinatura inicial. No campo de endereço use `nome-da-barbearia.eniv.com.br`.

Pelo terminal (com o túnel aberto):

```bash
npm run tenant:criar -- --nome "Casa do João" --tenant casa-do-joao --dominio casa-do-joao.eniv.com.br
npm run admin:criar -- --tenant casa-do-joao --nome "João" --email joao@gmail.com
```

Mais um endereço para a mesma barbearia: `npm run tenant:dominio -- --tenant casa-do-joao --dominio outro.endereco.com`.

Depois de cadastrar:

1. **Endereços `*.eniv.com.br`** funcionam sozinhos (DNS curinga). Abra o endereço: o certificado sai no primeiro acesso (leva alguns
   segundos).
2. **Domínio próprio** da barbearia (ex.: `casadojoao.com.br`): a barbearia cria, no DNS dela, um registro **A** apontando para
   `201.23.75.18`, e você cadastra o domínio (painel ou `tenant:dominio`).
3. **Login com Google (obrigatório)**: a equipe e os clientes entram pelo Google. Cadastre o endereço novo (`https://...`) em "Origens
   JavaScript autorizadas" no cliente OAuth do Google Cloud **antes de avisar o cliente**; sem isso o botão do Google não funciona. O
   painel lembra disso ao criar a barbearia. Só entra na equipe quem tem o e-mail cadastrado (conta Google com aquele e-mail).
4. **Ícones e marca**: pasta `branding/<tenant>/`. O que faltar usa `branding/_default`. Mudou a marca? Publique de novo (seção 6).

Limite do Let's Encrypt: 50 certificados **novos** por semana para o mesmo domínio. Sobra para o começo.

## 9. Backup

- **Backup automático da Magalu:** a instância tem backup diário, que cobre o banco **inteiro** (todos os projetos que usam
  `mini-apps`) e restaura a instância toda. Veja e restaure pelo console da Magalu (Banco de Dados, instância `mini-apps`).
- **Cópia só deste projeto, na sua máquina:**

  ```bash
  bash scripts/backupDoBanco.sh
  ```

  Gera `~/backups-agenda-ai/agenda-AAAA-MM-DD_HHMM.sql.gz` (pasta fora do repositório) e confere que as 11 tabelas estão lá. Não
  precisa de túnel. A cópia tem dados de clientes (telefones cifrados): não coloque em lugar público. Faça uma **antes de mudanças
  grandes** e de vez em quando.
- **Restaurar uma cópia** (num banco **vazio**, nunca por cima de dados reais sem pensar). Na VM:

  ```bash
  gzip -dc agenda-AAAA-MM-DD_HHMM.sql.gz | psql "<url do banco vazio>"
  ```

  Ainda **não testamos** uma restauração de ponta a ponta. Teste uma vez num banco novo antes de precisar dela de verdade.

## 10. Quando algo dá errado

| Sintoma | O que fazer |
|---|---|
| Site não abre / erro 502 | `ssh` na VM, `sudo systemctl status agenda-ai`; veja `sudo journalctl -u agenda-ai -n 50`; `sudo systemctl restart agenda-ai` |
| Site abre mas diz erro de banco | O banco da Magalu pode estar fora ou a senha mudou. Confira o console da Magalu e o `DATABASE_URL` em `/etc/agenda-ai.env` |
| Endereço novo dá erro de certificado | O domínio não está cadastrado no banco (painel ou `tenant:dominio`), ou o DNS não aponta para a VM. Teste: `nslookup endereco.eniv.com.br` deve dar `201.23.75.18` |
| `ECONNREFUSED 127.0.0.1:5433` no PC | O túnel está fechado (seção 3) |
| `Permission denied (publickey)` no SSH | Está usando outra chave. Use `-i ~/.ssh/id_rsa_magalu`. Sem a chave você precisa criar outra no console da Magalu |
| Mudei o esquema e deu erro de tabela ou coluna | Faltou `bash scripts/implantar.sh --esquema` (ou `npm run db:aplicar` local) |
| Meu IP mudou (caiu a energia, etc.) | Não precisa fazer nada: o SSH da VM não depende do seu IP (só aceita a sua chave, sem senha) |
| Mudei algo no painel e o app não refletiu | Confira se o `DATABASE_URL` do `.env` aponta para o mesmo banco que a VM usa (`/agenda`). Se estava em `/agenda_teste`, você mexeu no banco de teste |

## 11. Regras que valem sempre

- **Segredos nunca vão para o git, para o chat nem para mensagens**: `.env`, `/etc/agenda-ai.env`, chave SSH, senha do banco, chave
  do Mercado Pago. O `.env` já está no `.gitignore`.
- **`SESSION_SECRET` e `DATA_ENCRYPTION_KEY` não mudam depois que há clientes.** Trocar o primeiro desloga todo mundo; trocar o segundo
  torna os telefones já gravados ilegíveis.
- **O desenvolvimento usa o banco real** enquanto a `DATABASE_URL` do `.env` apontar para `/agenda` (seção 4).
- **Mexeu no esquema?** Altere só o `api/_lib/db/esquema.sql` (ele é idempotente) e publique com `--esquema`.
- **Não existe mais Vercel nem Mongo.** O app antigo foi desligado e o código dessas partes foi removido. O histórico está no git.

## 12. O que ainda não foi feito

- Enviar os commits para o GitHub (`git push`): hoje existem só no seu computador, no `agenda-ai-client` e no `agenda-ai-painel`.
- Testar uma restauração de backup de ponta a ponta.
- Página de retorno do pagamento (`/assinatura/retorno`), citada na URL padrão do Mercado Pago no painel.
- Dados de demonstração (`agendamentos:demo`): o script foi removido junto com o Mongo e não foi reescrito para o PostgreSQL.
