'use strict';

const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

function buildTransport(mailCfg) {
  return nodemailer.createTransport({
    host: mailCfg.host,
    port: mailCfg.port,
    secure: mailCfg.secure,
    auth:
      mailCfg.user && mailCfg.password
        ? { user: mailCfg.user, pass: mailCfg.password }
        : undefined,
  });
}

/** Corpo HTML genérico com tabela (até 50 linhas) para qualquer query. */
function buildHtml(name, rows, dateLabel) {
  if (rows.length === 0) {
    return `<p>Auditoria <strong>${name}</strong> (${dateLabel}): sem resultados. ✅</p>`;
  }
  const headers = Object.keys(rows[0]);
  const preview = rows.slice(0, 50);
  const headRow = headers.map((h) => `<th>${h}</th>`).join('');
  const bodyRows = preview
    .map(
      (row) =>
        `<tr>${headers
          .map((h) => `<td>${row[h] === null || row[h] === undefined ? '' : String(row[h])}</td>`)
          .join('')}</tr>`,
    )
    .join('');
  const extra =
    rows.length > preview.length
      ? `<p>(+${rows.length - preview.length} linha(s) — ver CSV em anexo.)</p>`
      : '';
  return `
    <p>Auditoria <strong>${name}</strong> (${dateLabel}): <strong>${rows.length}</strong> resultado(s). Detalhe completo no CSV em anexo.</p>
    <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px">
      <thead><tr style="background:#f2f2f2">${headRow}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
    ${extra}`;
}

/**
 * Envia o relatório de uma query. `to` (string com vírgulas) sobrepõe-se ao
 * destinatário por omissão do mailCfg.
 */
async function sendReport(mailCfg, { name, rows, csvPath, dateLabel, to }) {
  const transport = buildTransport(mailCfg);
  const count = rows.length;
  const subject = `[Auditoria] ${name} — ${count} resultado(s) (${dateLabel})`;

  const attachments = [];
  if (csvPath && fs.existsSync(csvPath)) {
    attachments.push({ filename: path.basename(csvPath), path: csvPath });
  }

  const info = await transport.sendMail({
    from: mailCfg.from,
    to: to && String(to).trim() ? to : mailCfg.to,
    subject,
    text: `Auditoria "${name}" (${dateLabel}): ${count} resultado(s). Ver CSV em anexo.`,
    html: buildHtml(name, rows, dateLabel),
    attachments,
  });
  return info.messageId;
}

module.exports = { sendReport, buildTransport, buildHtml };
