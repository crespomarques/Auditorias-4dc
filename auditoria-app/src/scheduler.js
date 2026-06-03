'use strict';

const cron = require('node-cron');
const store = require('./store');
const { runQueryConfig } = require('./runner');

const tasks = new Map(); // id -> cron task

/** Converte a configuração de agendamento numa expressão cron de 5 campos. */
function toCron(schedule) {
  if (schedule.frequency === 'cron' && schedule.cron) return schedule.cron;
  const [hh, mm] = String(schedule.time || '06:00').split(':');
  const h = Number.parseInt(hh, 10) || 0;
  const m = Number.parseInt(mm, 10) || 0;
  switch (schedule.frequency) {
    case 'weekly':
      return `${m} ${h} * * ${schedule.dayOfWeek}`;
    case 'monthly':
      return `${m} ${h} ${schedule.dayOfMonth} * *`;
    case 'daily':
    default:
      return `${m} ${h} * * *`;
  }
}

let runtime = null; // { sqlCfg, mailCfg, reportDir, timezone }

function stopAll() {
  for (const task of tasks.values()) task.stop();
  tasks.clear();
}

/** (Re)cria as tarefas cron a partir do store, apenas para queries ativas. */
function reload() {
  if (!runtime) return;
  stopAll();
  for (const q of store.getAll()) {
    if (!q.enabled) continue;
    const expr = toCron(q.schedule);
    if (!cron.validate(expr)) {
      console.warn(`[scheduler] cron inválido para "${q.name}": ${expr} — ignorada.`);
      continue;
    }
    const task = cron.schedule(
      expr,
      async () => {
        console.log(`[scheduler] a correr "${q.name}" (${expr})`);
        try {
          const fresh = store.get(q.id) || q;
          const res = await runQueryConfig(fresh, runtime);
          console.log(`[scheduler] "${q.name}": ${res.rowCount} resultado(s), email=${res.mailed}`);
        } catch (err) {
          console.error(`[scheduler] erro em "${q.name}": ${err.message}`);
        }
      },
      { timezone: runtime.timezone },
    );
    tasks.set(q.id, task);
  }
  console.log(`[scheduler] ${tasks.size} tarefa(s) agendada(s).`);
}

function init(rt) {
  runtime = rt;
  reload();
}

module.exports = { init, reload, toCron, stopAll };
