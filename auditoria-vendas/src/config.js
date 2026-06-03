'use strict';

const path = require('path');
const dotenv = require('dotenv');

// Carrega o .env a partir da raiz do projeto (um nível acima de src/).
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

/** Lê uma variável obrigatória ou lança um erro claro. */
function required(name) {
  const value = process.env[name];
  if (value === undefined || value === null || String(value).trim() === '') {
    throw new Error(`Variável de ambiente obrigatória em falta: ${name}. Confirma o ficheiro .env.`);
  }
  return String(value).trim();
}

/** Lê uma variável opcional com valor por omissão. */
function optional(name, fallback = '') {
  const value = process.env[name];
  return value === undefined || value === null || String(value).trim() === ''
    ? fallback
    : String(value).trim();
}

/** Interpreta uma variável booleana ("true"/"1"/"yes"). */
function bool(name, fallback = false) {
  const value = optional(name, fallback ? 'true' : 'false').toLowerCase();
  return value === 'true' || value === '1' || value === 'yes' || value === 'sim';
}

const trusted = bool('SQL_TRUSTED', false);

const config = {
  sql: {
    server: required('SQL_SERVER'),
    instance: optional('SQL_INSTANCE'),
    database: required('SQL_DATABASE'),
    port: Number.parseInt(optional('SQL_PORT', '1433'), 10),
    trusted,
    user: trusted ? undefined : optional('SQL_USER'),
    password: trusted ? undefined : optional('SQL_PASSWORD'),
    encrypt: bool('SQL_ENCRYPT', false),
    trustServerCertificate: bool('SQL_TRUST_SERVER_CERTIFICATE', true),
  },
  mail: {
    host: optional('SMTP_HOST'),
    port: Number.parseInt(optional('SMTP_PORT', '587'), 10),
    secure: bool('SMTP_SECURE', false),
    user: optional('SMTP_USER'),
    password: optional('SMTP_PASSWORD'),
    from: optional('MAIL_FROM', 'auditoria@farmaciaviva.pt'),
    to: optional('MAIL_TO', 'geral@farmaciaviva.pt'),
    sendWhenEmpty: bool('MAIL_SEND_WHEN_EMPTY', false),
  },
  reportDir: optional('REPORT_DIR', 'relatorios'),
};

module.exports = { config, required, optional, bool };
