'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'queries.json');

function ensure() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, '[]', 'utf8');
}

function readAll() {
  ensure();
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeAll(list) {
  ensure();
  fs.writeFileSync(FILE, JSON.stringify(list, null, 2), 'utf8');
}

/** Valores por omissão de uma query nova. */
function defaults() {
  return {
    name: '',
    sql: '',
    enabled: true,
    // Intervalo de datas que a query cobre.
    dateMode: 'previous_day', // 'previous_day' | 'last_n_days' | 'custom'
    lastNDays: 1,
    customStart: null, // 'YYYY-MM-DD'
    customEnd: null, // 'YYYY-MM-DD'
    // Quando enviar o email.
    schedule: {
      frequency: 'daily', // 'daily' | 'weekly' | 'monthly' | 'cron'
      time: '06:00', // HH:MM
      dayOfWeek: 1, // 0=domingo .. 6=sábado (weekly)
      dayOfMonth: 1, // 1..28 (monthly)
      cron: '', // expressão cron livre (frequency='cron')
    },
    recipients: '', // vazio = usa MAIL_TO; vírgulas para vários
    sendWhenEmpty: false,
    lastRun: null, // { at, status, rowCount, csvPath, error }
  };
}

/** Junta dados recebidos com os defaults, validando os campos chave. */
function normalize(input, base = defaults()) {
  const out = { ...base, ...input };
  out.name = String(out.name || '').trim();
  out.sql = String(out.sql || '');
  out.enabled = Boolean(out.enabled);
  out.sendWhenEmpty = Boolean(out.sendWhenEmpty);
  out.recipients = String(out.recipients || '').trim();

  if (!['previous_day', 'last_n_days', 'custom'].includes(out.dateMode)) {
    out.dateMode = 'previous_day';
  }
  out.lastNDays = Math.max(1, Number.parseInt(out.lastNDays, 10) || 1);

  const s = { ...defaults().schedule, ...(input.schedule || base.schedule || {}) };
  if (!['daily', 'weekly', 'monthly', 'cron'].includes(s.frequency)) s.frequency = 'daily';
  if (!/^\d{1,2}:\d{2}$/.test(String(s.time || ''))) s.time = '06:00';
  s.dayOfWeek = Math.min(6, Math.max(0, Number.parseInt(s.dayOfWeek, 10) || 0));
  s.dayOfMonth = Math.min(28, Math.max(1, Number.parseInt(s.dayOfMonth, 10) || 1));
  s.cron = String(s.cron || '').trim();
  out.schedule = s;

  return out;
}

function getAll() {
  return readAll();
}

function get(id) {
  return readAll().find((q) => q.id === id) || null;
}

function create(data) {
  const list = readAll();
  const item = normalize(data);
  item.id = crypto.randomUUID();
  item.createdAt = new Date().toISOString();
  item.updatedAt = item.createdAt;
  list.push(item);
  writeAll(list);
  return item;
}

function update(id, data) {
  const list = readAll();
  const idx = list.findIndex((q) => q.id === id);
  if (idx === -1) return null;
  const merged = normalize(data, list[idx]);
  merged.id = id;
  merged.createdAt = list[idx].createdAt;
  merged.lastRun = list[idx].lastRun;
  merged.updatedAt = new Date().toISOString();
  list[idx] = merged;
  writeAll(list);
  return merged;
}

function remove(id) {
  const list = readAll();
  const next = list.filter((q) => q.id !== id);
  if (next.length === list.length) return false;
  writeAll(next);
  return true;
}

/** Regista o resultado da última execução de uma query. */
function recordRun(id, run) {
  const list = readAll();
  const idx = list.findIndex((q) => q.id === id);
  if (idx === -1) return null;
  list[idx].lastRun = { at: new Date().toISOString(), ...run };
  writeAll(list);
  return list[idx];
}

module.exports = { getAll, get, create, update, remove, recordRun, normalize, defaults };
