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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Decide se um erro de envio é temporário (vale a pena tentar de novo) — por
 * exemplo o 421 "Try again later" da Google, ou falhas de ligação. Erros
 * permanentes (5xx, autenticação) não são repetidos.
 */
function isTransientMailError(err) {
  if (!err) return false;
  const code = err.responseCode; // código SMTP numérico (ex.: 421, 451)
  if (typeof code === 'number' && code >= 400 && code < 500) return true;
  const c = String(err.code || '').toUpperCase();
  if (['ETIMEDOUT', 'ETIMEOUT', 'ECONNRESET', 'ESOCKET', 'ECONNECTION', 'EAI_AGAIN', 'EDNS'].includes(c))
    return true;
  const msg = String(err.message || '');
  if (/try again later|closing connection|rate|4\.7\.0|\b4\d\d\b/i.test(msg)) return true;
  return false;
}

/**
 * Envia o relatório de uma query. `to` (string com vírgulas) sobrepõe-se ao
 * destinatário por omissão do mailCfg.
 *
 * Em caso de erro temporário (ex.: 421 da Google), tenta novamente até
 * mailCfg.retries vezes, com mailCfg.retryDelayMs de intervalo.
 */
async function sendReport(mailCfg, { name, rows, csvPath, dateLabel, to }) {
  const transport = buildTransport(mailCfg);
  const count = rows.length;
  const subject = `[Auditoria] ${name} — ${count} resultado(s) (${dateLabel})`;

  const attachments = [];
  if (csvPath && fs.existsSync(csvPath)) {
    attachments.push({ filename: path.basename(csvPath), path: csvPath });
  }

  const message = {
    from: mailCfg.from,
    to: to && String(to).trim() ? to : mailCfg.to,
    subject,
    text: `Auditoria "${name}" (${dateLabel}): ${count} resultado(s). Ver CSV em anexo.`,
    html: buildHtml(name, rows, dateLabel),
    attachments,
  };

  const maxAttempts = Math.max(1, mailCfg.retries || 3);
  const delay = mailCfg.retryDelayMs || 90000;
  let lastErr;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const info = await transport.sendMail(message);
      if (attempt > 1) {
        console.log(`[mailer] email enviado à ${attempt}ª tentativa ("${name}").`);
      }
      return info.messageId;
    } catch (err) {
      lastErr = err;
      const transient = isTransientMailError(err);
      if (attempt < maxAttempts && transient) {
        console.warn(
          `[mailer] tentativa ${attempt}/${maxAttempts} falhou: ${err.message}. ` +
            `Nova tentativa em ${Math.round(delay / 1000)}s...`,
        );
        await sleep(delay);
        continue;
      }
      break; // erro permanente ou esgotadas as tentativas
    }
  }
  throw lastErr;
}

module.exports = { sendReport, buildTransport, buildHtml, isTransientMailError };
