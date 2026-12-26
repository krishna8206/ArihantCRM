const ExcelJS = require('exceljs');

/**
 * Parses an uploaded Excel (.xlsx/.xls) or CSV buffer into an array of row objects
 * keyed by normalized header names.
 */
async function parseSpreadsheetBuffer(buffer, originalName = '') {
  const workbook = new ExcelJS.Workbook();
  const lower = originalName.toLowerCase();

  if (lower.endsWith('.csv')) {
    const { Readable } = require('stream');
    await workbook.csv.read(Readable.from(buffer));
  } else {
    await workbook.xlsx.load(buffer);
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) return [];

  const headers = [];
  const rows = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      row.eachCell((cell, colNumber) => {
        headers[colNumber] = String(cell.value || '')
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
      });
      return;
    }

    const record = {};
    let hasValue = false;
    headers.forEach((header, colNumber) => {
      if (!header) return;
      const cell = row.getCell(colNumber);
      let val = cell.value;
      if (val && typeof val === 'object' && val.text !== undefined) {
        val = val.text;
      }
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        hasValue = true;
      }
      record[header] = val !== null && val !== undefined ? val : '';
    });

    if (hasValue) {
      rows.push({ rowNumber, data: record });
    }
  });

  return rows;
}

/**
 * Generates a styled Excel (.xlsx) Buffer from column definitions and data rows.
 */
async function buildExcelBuffer({ sheetName = 'Report', columns = [], rows = [] }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ArihantCRM - Arihant Engineering Works';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName);
  sheet.columns = columns;

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1E3A5F' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };

  rows.forEach((row) => {
    sheet.addRow(row);
  });

  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  return workbook.xlsx.writeBuffer();
}

/**
 * Generates a styled multi-sheet Excel (.xlsx) Buffer.
 */
async function buildMultiSheetExcelBuffer(sheets = []) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ArihantCRM - Arihant Engineering Works';
  workbook.created = new Date();

  for (const def of sheets) {
    const safeName = String(def.sheetName || 'Sheet').slice(0, 31);
    const sheet = workbook.addWorksheet(safeName);
    sheet.columns = def.columns || [];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E3A5F' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };

    (def.rows || []).forEach((row) => {
      sheet.addRow(row);
    });

    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  }

  return workbook.xlsx.writeBuffer();
}

module.exports = {
  parseSpreadsheetBuffer,
  buildExcelBuffer,
  buildMultiSheetExcelBuffer,
};
