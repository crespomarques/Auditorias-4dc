'use strict';

const $ = (id) => document.getElementById(id);
const api = async (url, opts) => {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
};

let settings = { defaultRecipient: '', timezone: '' };

const DOW = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function toast(msg, isErr) {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast' + (isErr ? ' err' : '');
  setTimeout(() => (t.className = 'toast hidden'), 3200);
}

// ---- Render helpers --------------------------------------------------

function dateModeLabel(q) {
  if (q.dateMode === 'last_n_days') return `Últimos ${q.lastNDays} dia(s)`;
  if (q.dateMode === 'custom') return `${q.customStart || '?'} a ${q.customEnd || '?'}`;
  return 'Dia anterior';
}

function scheduleLabel(q) {
  const s = q.schedule;
  if (s.frequency === 'cron') return `cron: ${s.cron || q.cron}`;
  if (s.frequency === 'daily') return `Diária às ${s.time}`;
  if (s.frequency === 'weekly') return `${DOW[s.dayOfWeek]} às ${s.time}`;
  if (s.frequency === 'monthly') return `Dia ${s.dayOfMonth} às ${s.time}`;
  return q.cron;
}

function lastRunCell(q) {
  if (!q.lastRun) return '<span class="badge none">nunca</span>';
  const r = q.lastRun;
  const when = new Date(r.at).toLocaleString('pt-PT');
  if (r.status === 'ok') {
    return `<span class="badge ok">${r.rowCount} result.</span><br><span class="muted">${when}${r.mailed ? ' · email enviado' : ''}</span>`;
  }
  return `<span class="badge err">erro</span><br><span class="muted" title="${r.error || ''}">${when}</span>`;
}

async function loadQueries() {
  const list = await api('/api/queries');
  const body = $('queriesBody');
  if (!list.length) {
    body.innerHTML = '<tr><td colspan="6" class="muted">Sem queries. Cria a primeira em “+ Nova query”.</td></tr>';
    return;
  }
  body.innerHTML = list
    .map(
      (q) => `
    <tr>
      <td><strong>${escapeHtml(q.name)}</strong></td>
      <td>${dateModeLabel(q)}</td>
      <td>${escapeHtml(scheduleLabel(q))}</td>
      <td>${lastRunCell(q)}</td>
      <td>${q.enabled ? '✅' : '⏸️'}</td>
      <td><div class="row-actions">
        <button class="btn sm" data-run="${q.id}">Correr já</button>
        <button class="btn sm" data-edit="${q.id}">Editar</button>
        <button class="btn sm danger" data-del="${q.id}">Apagar</button>
      </div></td>
    </tr>`,
    )
    .join('');
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ---- Editor ----------------------------------------------------------

function openModal(q) {
  $('formError').className = 'error hidden';
  $('modalTitle').textContent = q ? 'Editar query' : 'Nova query';
  $('qId').value = q?.id || '';
  $('qName').value = q?.name || '';
  $('qSql').value = q?.sql || '';
  $('qDateMode').value = q?.dateMode || 'previous_day';
  $('qLastNDays').value = q?.lastNDays || 1;
  $('qCustomStart').value = q?.customStart || '';
  $('qCustomEnd').value = q?.customEnd || '';
  const s = q?.schedule || {};
  $('qFrequency').value = s.frequency || 'daily';
  $('qTime').value = s.time || '06:00';
  $('qDayOfWeek').value = String(s.dayOfWeek ?? 1);
  $('qDayOfMonth').value = s.dayOfMonth ?? 1;
  $('qCron').value = s.cron || '';
  $('qRecipients').value = q?.recipients || '';
  $('qSendWhenEmpty').checked = !!q?.sendWhenEmpty;
  $('qEnabled').checked = q ? !!q.enabled : true;
  refreshDateMode();
  refreshFrequency();
  $('overlay').className = 'overlay';
}

function closeModal() {
  $('overlay').className = 'overlay hidden';
}

function refreshDateMode() {
  const mode = $('qDateMode').value;
  $('wrapNDays').style.display = mode === 'last_n_days' ? '' : 'none';
  $('wrapCustomStart').style.display = mode === 'custom' ? '' : 'none';
  $('wrapCustomEnd').style.display = mode === 'custom' ? '' : 'none';
}

function refreshFrequency() {
  const f = $('qFrequency').value;
  $('wrapTime').style.display = f === 'cron' ? 'none' : '';
  $('wrapDow').style.display = f === 'weekly' ? '' : 'none';
  $('wrapDom').style.display = f === 'monthly' ? '' : 'none';
  $('wrapCron').style.display = f === 'cron' ? '' : 'none';
  updateCronPreview();
}

function updateCronPreview() {
  const f = $('qFrequency').value;
  const [h, m] = ($('qTime').value || '06:00').split(':');
  let expr = '';
  if (f === 'cron') expr = $('qCron').value || '(define a expressão)';
  else if (f === 'daily') expr = `${+m} ${+h} * * *`;
  else if (f === 'weekly') expr = `${+m} ${+h} * * ${$('qDayOfWeek').value}`;
  else if (f === 'monthly') expr = `${+m} ${+h} ${$('qDayOfMonth').value} * *`;
  $('cronPreview').textContent = `Cron: ${expr}  ·  fuso ${settings.timezone}`;
}

function readForm() {
  return {
    name: $('qName').value,
    sql: $('qSql').value,
    dateMode: $('qDateMode').value,
    lastNDays: +$('qLastNDays').value,
    customStart: $('qCustomStart').value || null,
    customEnd: $('qCustomEnd').value || null,
    schedule: {
      frequency: $('qFrequency').value,
      time: $('qTime').value,
      dayOfWeek: +$('qDayOfWeek').value,
      dayOfMonth: +$('qDayOfMonth').value,
      cron: $('qCron').value,
    },
    recipients: $('qRecipients').value,
    sendWhenEmpty: $('qSendWhenEmpty').checked,
    enabled: $('qEnabled').checked,
  };
}

// ---- Events ----------------------------------------------------------

$('btnNew').onclick = () => openModal(null);
$('btnClose').onclick = closeModal;
$('btnCancel').onclick = closeModal;
$('qDateMode').onchange = refreshDateMode;
$('qFrequency').onchange = refreshFrequency;
['qTime', 'qCron', 'qDayOfWeek', 'qDayOfMonth'].forEach((id) => ($(id).oninput = updateCronPreview));

$('queryForm').onsubmit = async (e) => {
  e.preventDefault();
  const id = $('qId').value;
  const payload = readForm();
  try {
    if (id) await api(`/api/queries/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
    else await api('/api/queries', { method: 'POST', body: JSON.stringify(payload) });
    closeModal();
    await loadQueries();
    toast('Query guardada.');
  } catch (err) {
    const box = $('formError');
    box.textContent = err.message;
    box.className = 'error';
  }
};

$('queriesBody').onclick = async (e) => {
  const t = e.target;
  if (t.dataset.edit) {
    const q = await api(`/api/queries/${t.dataset.edit}`);
    openModal(q);
  } else if (t.dataset.del) {
    if (!confirm('Apagar esta query?')) return;
    await api(`/api/queries/${t.dataset.del}`, { method: 'DELETE' });
    await loadQueries();
    toast('Query apagada.');
  } else if (t.dataset.run) {
    t.disabled = true;
    t.textContent = 'A correr…';
    try {
      const { result } = await api(`/api/queries/${t.dataset.run}/run`, { method: 'POST' });
      toast(`Concluído: ${result.rowCount} resultado(s)${result.mailed ? ', email enviado' : ''}.`);
    } catch (err) {
      toast(err.message, true);
    } finally {
      await loadQueries();
    }
  }
};

$('btnTestDb').onclick = async () => {
  $('btnTestDb').disabled = true;
  try {
    await api('/api/test-db', { method: 'POST' });
    toast('Ligação à base de dados OK.');
  } catch (err) {
    toast(`Falha na ligação: ${err.message}`, true);
  } finally {
    $('btnTestDb').disabled = false;
  }
};

// ---- Init ------------------------------------------------------------

(async function init() {
  try {
    settings = await api('/api/settings');
    $('dbInfo').textContent = `base de dados: ${settings.database}`;
    $('defaultRecipient').textContent = settings.defaultRecipient;
  } catch {
    /* mostra mesmo assim */
  }
  await loadQueries();
})();
