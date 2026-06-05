'use strict';

const sql = require('mssql');

/**
 * Constrói a configuração do driver mssql. Reproduz a ligação já validada em
 * auditoria-vendas/src/db.js (servidor\instância, autenticação integrada ou
 * utilizador/password, encriptação).
 */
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
    requestTimeout: sqlCfg.requestTimeout || 300000,
    connectionTimeout: 30000,
  };

  if (sqlCfg.instance) {
    poolConfig.options.instanceName = sqlCfg.instance;
  } else {
    poolConfig.port = sqlCfg.port;
  }

  if (sqlCfg.trusted) {
    poolConfig.options.trustedConnection = true;
    poolConfig.authentication = { type: 'ntlm', options: {} };
  } else {
    poolConfig.user = sqlCfg.user;
    poolConfig.password = sqlCfg.password;
  }

  return poolConfig;
}

/**
 * Corre uma query, opcionalmente com os parâmetros de data @inicio e @fim.
 * As queries podem (mas não têm de) referenciar @inicio / @fim.
 */
async function runQuery(sqlCfg, queryText, params = {}) {
  const pool = await sql.connect(buildPoolConfig(sqlCfg));
  try {
    const request = pool.request();
    if (params.inicio instanceof Date) request.input('inicio', sql.DateTime, params.inicio);
    if (params.fim instanceof Date) request.input('fim', sql.DateTime, params.fim);
    const result = await request.query(queryText);
    return result.recordset || [];
  } finally {
    await pool.close();
  }
}

/** Testa a ligação (SELECT 1). */
async function testConnection(sqlCfg) {
  const pool = await sql.connect(buildPoolConfig(sqlCfg));
  try {
    await pool.request().query('SELECT 1 AS ok');
    return true;
  } finally {
    await pool.close();
  }
}

module.exports = { runQuery, testConnection, buildPoolConfig };
