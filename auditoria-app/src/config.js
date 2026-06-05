'use strict';

const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

function optional(name, fallback = '') {
  const value = process.env[name];
  return value === undefined || value === null || String(value).trim() === ''
    ? fallback
    : String(value).trim();
}

function bool(name, fallback = false) {
  const value = optional(name, fallback ? 'true' : 'false').toLowerCase();
  return value === 'true' || value === '1' || value === 'yes' || value === 'sim';
}

const trusted = bool('SQL_TRUSTED', false);

const config = {
  port: Number.parseInt(optional('PORT', '4500'), 10),
  timezone: optional('TIMEZONE', 'Europe/Lisbon'),
  reportDir: optional('REPORT_DIR', 'relatorios'),
  sql: {
    server: optional('SQL_SERVER'),
    instance: optional('SQL_INSTANCE'),
    database: optional('SQL_DATABASE'),
    port: Number.parseInt(optional('SQL_PORT', '1433'), 10),
    trusted,
    user: trusted ? undefined : optional('SQL_USER'),
    password: trusted ? undefined : optional('SQL_PASSWORD'),
    encrypt: bool('SQL_ENCRYPT', false),
    trustServerCertificate: bool('SQL_TRUST_SERVER_CERTIFICATE', true),
    // Tempo máximo (ms) que a app espera por uma query. Períodos grandes podem
    // precisar de mais tempo. Por omissão 5 minutos.
    requestTimeout: Number.parseInt(optional('SQL_REQUEST_TIMEOUT', '300000'), 10),
  },
  mail: {
    host: optional('SMTP_HOST'),
    port: Number.parseInt(optional('SMTP_PORT', '587'), 10),
    secure: bool('SMTP_SECURE', false),
    user: optional('SMTP_USER'),
    password: optional('SMTP_PASSWORD'),
    from: optional('MAIL_FROM', 'auditoria@farmaciaviva.pt'),
    to: optional('MAIL_TO', 'geral@farmaciaviva.pt'),
    // Reenvio automático em caso de falha temporária (ex.: 421 da Google).
    retries: Number.parseInt(optional('SMTP_RETRIES', '3'), 10),
    retryDelayMs: Number.parseInt(optional('SMTP_RETRY_DELAY_MS', '90000'), 10),
  },
};

module.exports = { config, optional, bool };
