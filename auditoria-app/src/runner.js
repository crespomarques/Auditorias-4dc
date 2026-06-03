'use strict';

const { runQuery } = require('./db');
const { writeCsv, slugify } = require('./csv');
const { sendReport } = require('./mailer');
const store = require('./store');

/** Início do dia (00:00 local) para uma data. */
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Calcula o intervalo [inicio, fim) que a query cobre, a partir da sua
 * configuração de datas. `fim` é exclusivo (meia-noite do dia seguinte).
 */
function resolveDates(qcfg, now = new Date()) {
  const today = startOfDay(now);

  if (qcfg.dateMode === 'custom' && qcfg.customStart && qcfg.customEnd) {
    const inicio = startOfDay(new Date(`${qcfg.customStart}T00:00:00`));
    const fimDay = startOfDay(new Date(`${qcfg.customEnd}T00:00:00`));
    const fim = new Date(fimDay.getTime() + 24 * 60 * 60 * 1000); // fim inclusivo
    return { inicio, fim, label: `${qcfg.customStart} a ${qcfg.customEnd}` };
  }

  if (qcfg.dateMode === 'last_n_days') {
    const n = Math.max(1, qcfg.lastNDays || 1);
    const inicio = new Date(today.getTime() - n * 24 * 60 * 60 * 1000);
    const fim = today; // até ao início de hoje (exclui hoje)
    return { inicio, fim, label: `últimos ${n} dia(s)` };
  }

  // previous_day (omissão): só o dia anterior.
  const inicio = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const fim = today;
  const d = inicio;
  const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')} (dia anterior)`;
  return { inicio, fim, label };
}

/**
 * Executa uma query configurada: corre na BD, gera CSV e (se aplicável) envia
 * email. Regista o resultado no store. Devolve um resumo.
 */
async function runQueryConfig(qcfg, { sqlCfg, mailCfg, reportDir }, now = new Date()) {
  const { inicio, fim, label } = resolveDates(qcfg, now);
  try {
    const rows = await runQuery(sqlCfg, qcfg.sql, { inicio, fim });
    const csvPath = writeCsv(rows, reportDir, slugify(qcfg.name), now);

    let mailed = false;
    if (rows.length > 0 || qcfg.sendWhenEmpty) {
      await sendReport(mailCfg, {
        name: qcfg.name,
        rows,
        csvPath,
        dateLabel: label,
        to: qcfg.recipients,
      });
      mailed = true;
    }

    const run = { status: 'ok', rowCount: rows.length, csvPath, mailed, error: null };
    store.recordRun(qcfg.id, run);
    return { ...run, inicio, fim, label };
  } catch (err) {
    const run = {
      status: 'erro',
      rowCount: null,
      csvPath: null,
      mailed: false,
      error: err && err.message ? err.message : String(err),
    };
    store.recordRun(qcfg.id, run);
    throw err;
  }
}

module.exports = { runQueryConfig, resolveDates };
