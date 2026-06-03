'use strict';

const fs = require('fs');
const path = require('path');
const sql = require('mssql');

/** Constrói o objeto de configuração do driver mssql a partir do config da app. */
function buildPoolConfig(sqlCfg) {
  const poolConfig = {
    server: sqlCfg.server,
    database: sqlCfg.database,
    options: {
      encrypt: sqlCfg.encrypt,
      trustServerCertificate: sqlCfg.trustServerCertificate,
      enableArithAbort: true,
    },
    pool: { max: 5, min: 0, idleTimeoutMillis: 30000 },
    requestTimeout: 60000,
    connectionTimeout: 30000,
  };

  // Instância nomeada (servidor\instância) tem prioridade sobre a porta.
  if (sqlCfg.instance) {
    poolConfig.options.instanceName = sqlCfg.instance;
  } else {
    poolConfig.port = sqlCfg.port;
  }

  if (sqlCfg.trusted) {
    // Autenticação integrada do Windows (a conta do Task Scheduler).
    poolConfig.options.trustedConnection = true;
    poolConfig.authentication = { type: 'ntlm', options: {} };
  } else {
    poolConfig.user = sqlCfg.user;
    poolConfig.password = sqlCfg.password;
  }

  return poolConfig;
}

/** Lê o ficheiro .sql da pasta queries/. */
function loadQuery(fileName) {
  const queryPath = path.resolve(__dirname, 'queries', fileName);
  return fs.readFileSync(queryPath, 'utf8');
}

/**
 * Liga à base de dados, corre a query e devolve as linhas (recordset).
 * Garante o fecho da ligação mesmo em caso de erro.
 */
async function runQuery(sqlCfg, queryText) {
  const pool = await sql.connect(buildPoolConfig(sqlCfg));
  try {
    const result = await pool.request().query(queryText);
    return result.recordset || [];
  } finally {
    await pool.close();
  }
}

/** Testa apenas a ligação (SELECT 1). Útil para diagnóstico. */
async function testConnection(sqlCfg) {
  const pool = await sql.connect(buildPoolConfig(sqlCfg));
  try {
    await pool.request().query('SELECT 1 AS ok');
    return true;
  } finally {
    await pool.close();
  }
}

module.exports = { runQuery, testConnection, loadQuery, buildPoolConfig };
