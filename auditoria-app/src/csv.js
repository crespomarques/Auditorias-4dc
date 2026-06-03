'use strict';

const fs = require('fs');
const path = require('path');

/** YYYY-MM-DD para nomes de ficheiro. */
function stamp(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/** Converte um nome de query num slug seguro para ficheiro. */
function slugify(name) {
  return (
    String(name || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'query'
  );
}

/** Escapa um valor para CSV (RFC 4180), separador ";". */
function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const str = value instanceof Date ? value.toISOString() : String(value);
  return /[";\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

/**
 * Escreve o CSV diário em <reportDir>/<slug>-<YYYY-MM-DD>.csv e devolve o caminho.
 * BOM UTF-8 + separador ";" (abre corretamente no Excel PT).
 */
function writeCsv(rows, reportDir, slug, date = new Date()) {
  const absDir = path.isAbsolute(reportDir)
    ? reportDir
    : path.resolve(__dirname, '..', reportDir);
  fs.mkdirSync(absDir, { recursive: true });

  const filePath = path.join(absDir, `${slug}-${stamp(date)}.csv`);
  const separator = ';';
  let content = '﻿';

  if (rows.length === 0) {
    content += 'Sem resultados.\n';
  } else {
    const headers = Object.keys(rows[0]);
    content += headers.map(csvEscape).join(separator) + '\r\n';
    for (const row of rows) {
      content += headers.map((h) => csvEscape(row[h])).join(separator) + '\r\n';
    }
  }

  fs.writeFileSync(filePath, content, 'utf8');
  return filePath;
}

module.exports = { writeCsv, slugify, stamp, csvEscape };
