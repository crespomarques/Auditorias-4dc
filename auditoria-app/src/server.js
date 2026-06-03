'use strict';

const path = require('path');
const express = require('express');
const { config } = require('./config');
const store = require('./store');
const scheduler = require('./scheduler');
const { runQueryConfig } = require('./runner');
const { testConnection } = require('./db');
const { toCron } = require('./scheduler');

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.resolve(__dirname, '..', 'public')));

const runtime = {
  sqlCfg: config.sql,
  mailCfg: config.mail,
  reportDir: config.reportDir,
  timezone: config.timezone,
};

// ---- API -------------------------------------------------------------

// Definições visíveis na UI (sem segredos).
app.get('/api/settings', (req, res) => {
  res.json({
    defaultRecipient: config.mail.to,
    timezone: config.timezone,
    database: `${config.sql.server}${config.sql.instance ? '\\' + config.sql.instance : ''} / ${config.sql.database}`,
  });
});

app.get('/api/queries', (req, res) => {
  res.json(store.getAll().map((q) => ({ ...q, cron: toCron(q.schedule) })));
});

app.get('/api/queries/:id', (req, res) => {
  const q = store.get(req.params.id);
  if (!q) return res.status(404).json({ error: 'Query não encontrada.' });
  res.json(q);
});

app.post('/api/queries', (req, res) => {
  if (!String(req.body.name || '').trim()) return res.status(400).json({ error: 'Nome obrigatório.' });
  if (!String(req.body.sql || '').trim()) return res.status(400).json({ error: 'SQL obrigatório.' });
  const item = store.create(req.body);
  scheduler.reload();
  res.status(201).json(item);
});

app.put('/api/queries/:id', (req, res) => {
  const updated = store.update(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Query não encontrada.' });
  scheduler.reload();
  res.json(updated);
});

app.delete('/api/queries/:id', (req, res) => {
  const ok = store.remove(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Query não encontrada.' });
  scheduler.reload();
  res.json({ ok: true });
});

// Correr já uma query (independente do agendamento).
app.post('/api/queries/:id/run', async (req, res) => {
  const q = store.get(req.params.id);
  if (!q) return res.status(404).json({ error: 'Query não encontrada.' });
  try {
    const result = await runQueryConfig(q, runtime);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Testar a ligação à base de dados.
app.post('/api/test-db', async (req, res) => {
  try {
    await testConnection(config.sql);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

// ---- Arranque --------------------------------------------------------

const server = app.listen(config.port, () => {
  console.log(`[auditoria-app] a ouvir em http://localhost:${config.port}`);
  console.log(`[auditoria-app] fuso horário dos agendamentos: ${config.timezone}`);
  scheduler.init(runtime);
});

module.exports = { app, server };
