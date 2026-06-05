# Pôr a app a correr como serviço (escondida, sem ninguém mexer)

Objetivo: a app corre **em segundo plano** no servidor da farmácia, **arranca
sozinha**, **não tem janela visível** e **ninguém a fecha por engano**. O browser
passa a ser apenas o "painel de controlo" que se abre quando se quer mexer nas
auditorias (`http://localhost:4500`).

A forma mais robusta no Windows é instalar a app como **Serviço do Windows**,
usando uma ferramenta gratuita chamada **NSSM**.

## Passo 1 — Descarregar o NSSM (uma vez)
1. No browser do servidor, vá a **https://nssm.cc/download**.
2. Descarregue a versão estável (um ficheiro `.zip`).
3. Abra o ZIP, entre na pasta **`win64`** e **copie o ficheiro `nssm.exe`** para
   dentro da pasta da app: **`C:\auditoria-app`**.

## Passo 2 — Instalar o serviço

### Opção A (mais fácil) — pelo atalho
1. Na pasta `C:\auditoria-app`, carregue com o **botão direito** em
   **`instalar-servico.bat`** → **"Executar como administrador"**.
2. Siga as mensagens. No fim deve dizer **"FEITO! O servico esta instalado e a correr."**

> Antes disto, **feche a janela preta** da app, se ainda a tiver aberta (para não
> haver duas a usar a mesma porta).

### Opção B — manualmente (janela do NSSM)
1. Abra a **Linha de Comandos como administrador** (tecla Windows, escreva `cmd`,
   botão direito → "Executar como administrador").
2. Escreva:
   ```
   cd C:\auditoria-app
   nssm install AuditoriaFarmacia
   ```
3. Abre-se uma janela. Preencha:
   - **Path:** `C:\Program Files\nodejs\node.exe`
   - **Startup directory:** `C:\auditoria-app`
   - **Arguments:** `src\server.js`
4. No separador **Details**, em "Startup type" deixe **Automatic**.
5. Clique **"Install service"** e depois inicie-o (separende **services.msc** ou
   `nssm start AuditoriaFarmacia`).

## Passo 3 — Confirmar
Abra o browser em **http://localhost:4500**. A página deve aparecer — agora servida
pelo serviço, sem nenhuma janela aberta. Pode fechar o browser à vontade: o
serviço continua a trabalhar e a enviar os emails às horas marcadas.

## Gerir o serviço (precisa de administrador)
- **Ver/parar/iniciar:** abra **"Serviços"** (tecla Windows → escreva `Serviços`)
  e procure **"Auditoria Farmacia Viva"**.
- **Registo do que aconteceu:** ficheiro `C:\auditoria-app\servico.log`.
- **Remover o serviço:** botão direito em `remover-servico.bat` →
  "Executar como administrador".

## Atualizar uma auditoria
Continua tudo igual: abra `http://localhost:4500`, edite/adicione queries e guarde.
O serviço aplica as alterações na hora (não é preciso reiniciar nada).

> Se algum dia mudar o `.env` (credenciais), aí sim reinicie o serviço: em
> "Serviços", botão direito em "Auditoria Farmacia Viva" → **Reiniciar**.
