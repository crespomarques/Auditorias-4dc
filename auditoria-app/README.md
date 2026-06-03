# Auditoria APP — gestão de queries, agendamentos e datas

App web local que permite **criar e gerir várias auditorias sem mexer em código**:
escrever a query SQL, **agendar a frequência** do envio de email e **definir o
intervalo de datas** que cada query cobre. Por omissão, cada query corre para o
**dia anterior**.

> Complementa (não substitui) o script `auditoria-vendas/`. Aquele script continua
> a funcionar tal como está — esta app **não toca** nesse código.

## O que faz

- Interface no browser para **adicionar / editar / apagar** queries.
- Cada query tem:
  - **SQL** (pode usar os parâmetros `@inicio` e `@fim`);
  - **Intervalo de datas**: _dia anterior_ (omissão), _últimos N dias_ ou _personalizado_;
  - **Agendamento**: diário / semanal / mensal (hora à escolha) ou expressão **cron**;
  - **Destinatários** do email (por omissão `geral@farmaciaviva.pt`);
  - opção de **enviar email mesmo sem resultados**.
- **Agendador interno** (node-cron): às horas marcadas corre a query, gera o CSV e
  envia o email.
- Botão **"Correr já"** e histórico da última execução por query.

## Instalação

```bash
cd auditoria-app
npm install
copy .env.example .env   REM Windows  (cp no Linux/macOS)
```

Edita o `.env` com as credenciais da base de dados (FDIGITALCARE) e do SMTP —
são os **mesmos valores** do projeto `auditoria-vendas`.

## Utilizar

```bash
npm start
```

Abre **http://localhost:4500** no browser. Usa o botão _“Testar ligação”_ para
confirmar o acesso à base de dados.

```bash
npm run test:db   # testa só a ligação à BD pela linha de comandos
```

## Parâmetros de data nas queries

A app injeta dois parâmetros conforme o intervalo escolhido para cada query:

- `@inicio` — início do período (00:00);
- `@fim` — fim do período (**exclusivo**: 00:00 do dia seguinte ao último dia).

Numa query nova, filtra por eles:

```sql
SELECT ...
FROM dbo.Vendas
WHERE DataVenda >= @inicio
  AND DataVenda <  @fim;
```

Queries que calculam as datas internamente (como a de `auditoria-vendas`)
funcionam à mesma — basta não referenciar `@inicio`/`@fim`.

## Agendamento vs intervalo de datas

São coisas diferentes e independentes:

- **Agendamento** = _quando_ o email é enviado (ex.: todos os dias às 06:00).
- **Intervalo de datas** = _que período_ a query analisa (ex.: o dia anterior).

Exemplo típico: agendamento **diário às 06:00** + intervalo **dia anterior** →
todas as manhãs chega o relatório dos erros do dia anterior.

## Manter a app a correr (Windows)

O agendador interno só dispara enquanto o processo estiver vivo. Opções:

1. **Tarefa "Ao iniciar sessão"** no Agendador de Tarefas a executar
   `npm start` (ou `node src\server.js`) na pasta do projeto; ou
2. Um gestor de processos como **PM2** / **nssm** para correr como serviço do Windows.

## Estrutura

```
auditoria-app/
├── package.json
├── .env.example
├── data/queries.json        configuração das queries (criado em runtime)
├── relatorios/              CSV gerados
├── public/                  interface (HTML, CSS, JS)
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── src/
    ├── server.js            servidor Express + API REST
    ├── config.js            leitura do .env
    ├── db.js                ligação SQL Server (+ parâmetros @inicio/@fim)
    ├── store.js             persistência das queries (JSON)
    ├── runner.js            executa query -> CSV -> email
    ├── scheduler.js         agendador (node-cron)
    ├── csv.js               exportação CSV
    └── mailer.js            envio de email
```

## API (para integração)

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/queries` | lista as queries |
| POST | `/api/queries` | cria uma query |
| PUT | `/api/queries/:id` | atualiza |
| DELETE | `/api/queries/:id` | apaga |
| POST | `/api/queries/:id/run` | corre já |
| POST | `/api/test-db` | testa a ligação à BD |
| GET | `/api/settings` | definições não-sensíveis |
