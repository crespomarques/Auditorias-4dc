# Guia de instalação — App de Auditorias (para quem não é informático)

Este guia explica, passo a passo, como pôr a aplicação a funcionar pela primeira
vez num servidor/computador com **Windows**. Não precisa de saber programar.
Faça um passo de cada vez e, no fim de cada um, confirme que correu bem antes de
avançar.

> Sempre que aparecer texto assim `entre crases`, é algo para **escrever** ou
> **clicar**. Tudo o que está em PORTUGUÊS simples é uma explicação.

---

## Antes de começar — o que vai precisar

1. Acesso ao **servidor/computador Windows** onde a app vai correr.
2. A **pasta `auditoria-app`** (os ficheiros da aplicação).
3. Os **dados de acesso à base de dados** (servidor, base de dados, utilizador e
   palavra-passe) e os **dados do email** (servidor de email/SMTP). 
   - **Atalho importante:** se já tem o projeto anterior (`auditoria-vendas`) a
     funcionar, **estes dados são exatamente os mesmos** e pode reaproveitá-los
     (ver Passo 4).

---

## Passo 1 — Instalar o "motor" que corre a aplicação (Node.js)

A aplicação precisa de um programa de base chamado **Node.js**. Instala-se uma
única vez.

1. No servidor, abra o browser (Edge, Chrome…) e vá a **https://nodejs.org**.
2. Clique no botão grande que diz **"LTS"** (versão recomendada/estável). Vai
   transferir um ficheiro com nome parecido a `node-vXX-x64.msi`.
3. Faça **duplo-clique** nesse ficheiro transferido.
4. No instalador, clique sempre **"Next"** (Seguinte), aceite os termos, e no
   fim **"Install"** (Instalar). Se pedir permissão de administrador, diga
   **"Sim"**.
5. Quando terminar, clique **"Finish"** (Concluir).

**Como confirmar que ficou instalado:**

1. Carregue na tecla **Windows** do teclado, escreva `cmd` e abra a
   **"Linha de Comandos"** (uma janela preta).
2. Escreva exatamente `node --version` e carregue **Enter**.
3. Se aparecer algo como `v20.11.0` (um número de versão), está tudo certo. ✔️

---

## Passo 2 — Copiar a pasta da aplicação para o servidor

1. Copie a pasta **`auditoria-app`** inteira para um sítio fácil de encontrar,
   por exemplo: `C:\auditoria-app`.
2. A partir daqui, vamos assumir que a pasta está em **`C:\auditoria-app`**. Se a
   tiver posto noutro sítio, use sempre esse caminho.

---

## Passo 3 — Abrir a "linha de comandos" dentro da pasta

Vamos precisar de escrever 2 ou 3 comandos dentro da pasta da aplicação.

1. Abra o **Explorador de Ficheiros** e entre na pasta `C:\auditoria-app`.
2. Clique uma vez na **barra de endereço** lá em cima (onde aparece o caminho da
   pasta), apague o que está lá, escreva `cmd` e carregue **Enter**.
3. Abre-se uma janela preta **já dentro da pasta**. (Deve ver
   `C:\auditoria-app>` no início da linha.)

> Deixe esta janela aberta para os próximos passos.

---

## Passo 4 — Instalar as peças internas da aplicação

Na janela preta, escreva o seguinte e carregue **Enter**:

```
npm install
```

Vai aparecer bastante texto e demora um pouco (1 a 3 minutos). Quando voltar a
aparecer a linha `C:\auditoria-app>` à espera, terminou. ✔️

> Isto só é preciso fazer **uma vez** (descarrega as bibliotecas que a app usa).

---

## Passo 5 — Configurar os dados de acesso (ficheiro `.env`)

A app precisa de saber a que base de dados ligar e por que email enviar. Esses
dados ficam num ficheiro chamado **`.env`**.

### Opção A (mais fácil) — reaproveitar do projeto anterior

Se já tem o `auditoria-vendas` a funcionar, copie o `.env` de lá:

1. Na janela preta, escreva (ajuste o caminho se for diferente):

   ```
   copy C:\auditoria-vendas\.env C:\auditoria-app\.env
   ```

2. Carregue **Enter**. Se disser `1 file(s) copied`, está feito. ✔️
   (As definições extra da app — porta e fuso horário — têm valores
   automáticos, não precisa de mexer.)

### Opção B — criar de novo

1. Na janela preta, escreva e **Enter**:

   ```
   copy .env.example .env
   ```

2. Depois abra o ficheiro para preencher:

   ```
   notepad .env
   ```

3. Abre-se o **Bloco de Notas**. Preencha **só** os valores à direita do `=`:

   - **Base de dados:**
     - `SQL_SERVER=` → o nome do servidor (ex.: `FA04057`)
     - `SQL_INSTANCE=` → a instância (ex.: `FDIGITALCARE`)
     - `SQL_DATABASE=` → o nome da base de dados
     - `SQL_USER=` e `SQL_PASSWORD=` → utilizador e palavra-passe da base de dados
   - **Email (para enviar os relatórios):**
     - `SMTP_HOST=`, `SMTP_PORT=`, `SMTP_USER=`, `SMTP_PASSWORD=`
     - `MAIL_TO=geral@farmaciaviva.pt` (quem recebe, por omissão)

4. Vá a **Ficheiro → Guardar** e feche o Bloco de Notas.

> ⚠️ Nunca partilhe o ficheiro `.env` nem o envie por email — tem palavras-passe.

---

## Passo 6 — Testar a ligação à base de dados

Antes de arrancar a app a sério, confirme que os dados estão certos. Na janela
preta escreva e **Enter**:

```
npm run test:db
```

- Se aparecer **`Ligação OK`** → perfeito. ✔️
- Se aparecer um erro → os dados no `.env` estão errados ou o servidor não está
  acessível. Volte ao Passo 5 e confirme. (Guarde a mensagem de erro para pedir
  ajuda, se precisar.)

---

## Passo 7 — Arrancar a aplicação

Tem duas formas; escolha a que preferir.

**Forma fácil (duplo-clique):** na pasta `C:\auditoria-app`, faça duplo-clique no
ficheiro **`iniciar-app.bat`**.

**Forma manual:** na janela preta escreva `npm start` e **Enter**.

Em qualquer das formas, abre-se uma janela preta com a mensagem:

```
[auditoria-app] a ouvir em http://localhost:4500
```

> 👉 Enquanto quiser usar a app, **deixe esta janela preta aberta**. Se a fechar,
> a app desliga-se.

---

## Passo 8 — Abrir a aplicação no browser

1. No servidor, abra o browser.
2. Na barra de endereço escreva `http://localhost:4500` e **Enter**.
3. Deve ver a página **"Auditorias"**. ✔️
4. Clique no botão **"Testar ligação"** (canto superior direito) — deve dizer
   que a ligação à base de dados está OK.

---

## Passo 9 — Criar a primeira query (auditoria)

1. Clique em **"+ Nova query"**.
2. **Nome:** escreva algo claro, ex.: `Vendas de especialidade sem receita`.
3. **SQL:** cole a sua query (a que já funciona). 
   - Se quiser que a app controle as datas, use `@inicio` e `@fim` no `WHERE`,
     por exemplo: `... WHERE DataVenda >= @inicio AND DataVenda < @fim`.
   - Se a sua query já calcula as datas sozinha, também funciona — basta colar.
4. **Intervalo de datas:** deixe em **"Dia anterior"** (é o habitual).
5. **Agendamento:** escolha **"Diária"** e a hora (ex.: `06:00`).
6. **Destinatários:** deixe vazio para usar `geral@farmaciaviva.pt`, ou escreva
   outros emails separados por vírgulas.
7. Clique **"Guardar"**.

**Para experimentar já:** na lista, clique em **"Correr já"** ao lado da query.
Em segundos diz quantos resultados encontrou e se enviou o email. Vá ao email
para confirmar que chegou.

---

## Passo 10 — Deixar a app a trabalhar sozinha todos os dias

A app só envia os emails à hora marcada **enquanto estiver ligada** (a janela
preta aberta). Para não ter de a ligar à mão todos os dias, configure o Windows
para a arrancar automaticamente:

1. Carregue na tecla **Windows**, escreva `Agendador de Tarefas` e abra-o.
2. À direita, clique **"Criar Tarefa Básica…"**.
3. **Nome:** `App Auditorias`. Clique **Seguinte**.
4. **Disparador:** escolha **"Quando inicio sessão"** (ou "Ao arrancar o
   computador"). **Seguinte**.
5. **Ação:** **"Iniciar um programa"**. **Seguinte**.
6. Em **"Programa/script"**, clique **"Procurar…"** e escolha o ficheiro
   `C:\auditoria-app\iniciar-app.bat`. **Seguinte** e **Concluir**.

A partir de agora, sempre que o servidor ligar, a app arranca sozinha e envia os
relatórios às horas que definiu. ✔️

> Quer enviar relatórios mesmo quando o servidor reinicia a meio da noite?
> Na tarefa, escolha o disparador **"Ao arrancar o computador"** em vez de
> "Quando inicio sessão".

---

## Resumo rápido (para a próxima vez)

- **Ligar a app:** duplo-clique em `iniciar-app.bat` (ou já arranca sozinha).
- **Usar a app:** browser em `http://localhost:4500`.
- **Adicionar/alterar auditorias:** tudo pela página, sem mexer em ficheiros.
- **Desligar:** feche a janela preta.

---

## Se algo correr mal

- **"node não é reconhecido…"** → o Node.js não ficou instalado. Repita o Passo 1.
- **A página não abre** → a janela preta da app está fechada? Volte ao Passo 7.
- **Erro na ligação à base de dados** → reveja o `.env` (Passo 5) e teste com
  `npm run test:db` (Passo 6).
- **O email não chega** → confirme os dados `SMTP_…` no `.env`; veja a pasta de
  spam; confirme que o endereço em `MAIL_TO` está correto.

Guarde a mensagem de erro (uma fotografia ao ecrã serve) para pedir ajuda.
