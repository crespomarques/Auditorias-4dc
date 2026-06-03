'use strict';

/**
 * Auditoria diária de vendas de especialidade sem receita.
 *
 * Fluxo:
 *   1. Lê credenciais do .env  (config.js)
 *   2. Liga ao SQL Server FDIGITALCARE e corre a query  (db.js)
 *   3. Exporta os resultados para CSV diário em relatorios/  (report.js)
 *   4. Envia email para geral@farmaciaviva.pt com os erros  (mailer.js)
 *
 * Flags:
 *   --test-db    apenas testa a ligação à base de dados e sai
 *   --no-email   corre tudo mas NÃO envia email (gera só o CSV)
 */

const { config } = require('./config');
const { runQuery, testConnection, loadQuery } = require('./db');
const { writeCsv, todayStamp } = require('./report');
const { sendReport } = require('./mailer');

const args = process.argv.slice(2);
const TEST_DB = args.includes('--test-db');
const NO_EMAIL = args.includes('--no-email');

function log(message) {
  console.log(`[auditoria ${new Date().toISOString()}] ${message}`);
}

async function main() {
  if (TEST_DB) {
    log('A testar ligação à base de dados...');
    await testConnection(config.sql);
    log('Ligação OK.');
    return;
  }

  const dateLabel = todayStamp();

  // 1 + 2 — ler query e correr na BD
  log(`A ligar a ${config.sql.server}\\${config.sql.instance || ''} / ${config.sql.database}...`);
  const queryText = loadQuery('vendas-sem-receita.sql');
  const rows = await runQuery(config.sql, queryText);
  log(`Query concluída: ${rows.length} venda(s) sem receita encontradas.`);

  // 3 — exportar CSV
  const csvPath = writeCsv(rows, config.reportDir);
  log(`CSV gerado em: ${csvPath}`);

  // 4 — enviar email
  if (NO_EMAIL) {
    log('Flag --no-email ativa: email não enviado.');
    return;
  }

  if (rows.length === 0 && !config.mail.sendWhenEmpty) {
    log('Sem erros e MAIL_SEND_WHEN_EMPTY=false: email não enviado.');
    return;
  }

  log(`A enviar email para ${config.mail.to}...`);
  const messageId = await sendReport(config.mail, { rows, csvPath, dateLabel });
  log(`Email enviado (messageId: ${messageId}).`);
}

main()
  .then(() => {
    log('Concluído com sucesso.');
    process.exit(0);
  })
  .catch((err) => {
    console.error(`[auditoria ERRO] ${err && err.message ? err.message : err}`);
    if (err && err.stack) console.error(err.stack);
    process.exit(1);
  });
