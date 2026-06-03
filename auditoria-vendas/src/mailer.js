'use strict';

const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

/** Cria o transporte SMTP a partir do config de mail. */
function buildTransport(mailCfg) {
  return nodemailer.createTransport({
    host: mailCfg.host,
    port: mailCfg.port,
    secure: mailCfg.secure, // true para 465, false para 587 (STARTTLS)
    auth:
      mailCfg.user && mailCfg.password
        ? { user: mailCfg.user, pass: mailCfg.password }
        : undefined,
  });
}

/** Monta o corpo HTML com uma tabela resumo dos erros (até 50 linhas). */
function buildHtml(rows, dateLabel) {
  if (rows.length === 0) {
    return `<p>Auditoria de ${dateLabel}: <strong>sem vendas de especialidade sem receita</strong>. ✅</p>`;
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
      ? `<p>(+${rows.length - preview.length} linhas — ver CSV em anexo.)</p>`
      : '';

  return `
    <p>Auditoria de ${dateLabel}: foram detetadas <strong>${rows.length}</strong>
    venda(s) de especialidade <strong>sem receita</strong>. O detalhe completo segue em anexo (CSV).</p>
    <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px">
      <thead><tr style="background:#f2f2f2">${headRow}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
    ${extra}
  `;
}

/**
 * Envia o email com o relatório. Anexa o CSV.
 * @returns {Promise<string>} messageId do envio.
 */
async function sendReport(mailCfg, { rows, csvPath, dateLabel }) {
  const transport = buildTransport(mailCfg);

  const count = rows.length;
  const subject =
    count === 0
      ? `Auditoria vendas ${dateLabel} — sem erros`
      : `Auditoria vendas ${dateLabel} — ${count} venda(s) sem receita`;

  const attachments = [];
  if (csvPath && fs.existsSync(csvPath)) {
    attachments.push({ filename: path.basename(csvPath), path: csvPath });
  }

  const info = await transport.sendMail({
    from: mailCfg.from,
    to: mailCfg.to,
    subject,
    text:
      count === 0
        ? `Auditoria de ${dateLabel}: sem vendas de especialidade sem receita.`
        : `Auditoria de ${dateLabel}: ${count} venda(s) de especialidade sem receita. Ver CSV em anexo.`,
    html: buildHtml(rows, dateLabel),
    attachments,
  });

  return info.messageId;
}

module.exports = { sendReport, buildTransport, buildHtml };
