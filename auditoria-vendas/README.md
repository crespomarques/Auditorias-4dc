# Auditoria de Vendas — Especialidade sem Receita

Script Node.js que corre **diariamente** para detetar vendas de medicamentos de
especialidade (MSRM) feitas **sem receita** na base de dados **FDIGITALCARE**
(SQL Server), exporta os resultados para um **CSV diário** e envia um **email**
para `geral@farmaciaviva.pt`.

> **Nota:** este projeto é autónomo. Foi criado dentro do repositório `Fita-SW`
> (única origem disponível no ambiente remoto), mas não depende dele. Copia a
> pasta `auditoria-vendas/` para o teu local
> (`C:\Users\cresp\projeto-auditoria-farmacia`) se preferires.

## 1. Instalação

```bash
cd auditoria-vendas
npm install
```

## 2. Configuração

Copia o exemplo e preenche as credenciais:

```bash
copy .env.example .env   REM Windows
# cp .env.example .env    # Linux/macOS
```

Edita `.env`:

- **Base de dados:** `SQL_SERVER`, `SQL_INSTANCE`, `SQL_DATABASE` e a
  autenticação (`SQL_TRUSTED=true` para usar a conta de Windows do agendador, ou
  `SQL_USER`/`SQL_PASSWORD`).
- **Email:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`,
  `MAIL_TO`.

> A instância indicada foi `FA04057^FDIGITALCARE`. Em SQL Server o separador é a
> barra invertida (`FA04057\FDIGITALCARE`), por isso o `.env` separa servidor
> (`FA04057`) e instância (`FDIGITALCARE`).

## 3. Ajustar a query ⚠️

O ficheiro [`src/queries/vendas-sem-receita.sql`](src/queries/vendas-sem-receita.sql)
usa nomes de tabelas/colunas **aproximados** (comuns em software de farmácia).
**Confirma e ajusta** ao esquema real do FDIGITALCARE:

- como se identifica um produto de especialidade MSRM (`SujeitoReceita`, tipo,
  grupo...);
- como se sabe que a venda tem receita associada (`NumReceita`, tabela de
  receitas...).

## 4. Utilização

```bash
npm start              # corre tudo: query -> CSV -> email
npm run test:db        # testa só a ligação à base de dados
npm run dry-run        # corre query + CSV, sem enviar email
```

Os CSV ficam em `relatorios/vendas-sem-receita-AAAA-MM-DD.csv`.

## 5. Agendamento (Windows Task Scheduler)

1. Abre o **Agendador de Tarefas** → **Criar Tarefa Básica**.
2. Disparador: **Diariamente** à hora pretendida (ex.: 07:00).
3. Ação: **Iniciar um programa** → seleciona `run-auditoria.bat`
   (na pasta do projeto).
4. Em "Iniciar em", indica a pasta do projeto.
5. Marca **"Executar com privilégios mais elevados"** se usares autenticação
   integrada de Windows na BD.

O `run-auditoria.bat` regista a saída em `auditoria.log`.

## Estrutura

```
auditoria-vendas/
├── package.json
├── .env.example
├── run-auditoria.bat
├── relatorios/                 CSV diários (gerados)
└── src/
    ├── index.js                orquestração (1->4)
    ├── config.js               leitura do .env
    ├── db.js                   ligação SQL Server + run da query
    ├── report.js               exportação CSV
    ├── mailer.js               envio de email (nodemailer)
    └── queries/
        └── vendas-sem-receita.sql
```
