'use strict';

const fs = require('fs');
const path = require('path');

/** Devolve a data de hoje no formato YYYY-MM-DD (para o nome do ficheiro). */
function todayStamp(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/** Escapa um valor para CSV (RFC 4180): aspas duplas e separadores. */
function csvEscape(value) {
  if (value === null || value === undefined) return '';
  const str = value instanceof Date ? value.toISOString() : String(value);
  if (/[";\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Escreve as linhas num CSV diário em reportDir e devolve o caminho do ficheiro.
 * Usa ";" como separador (convenção PT para abrir bem no Excel) e BOM UTF-8.
 */
function writeCsv(rows, reportDir, date = new Date()) {
  const absDir = path.isAbsolute(reportDir)
    ? reportDir
    : path.resolve(__dirname, '..', reportDir);
  fs.mkdirSync(absDir, { recursive: true });

  const fileName = `vendas-sem-receita-${todayStamp(date)}.csv`;
  const filePath = path.join(absDir, fileName);

  const separator = ';';
  let content = '﻿'; // BOM para acentos no Excel

  if (rows.length === 0) {
    content += 'Sem erros detetados.\n';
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

module.exports = { writeCsv, todayStamp, csvEscape };
