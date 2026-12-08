import path from 'path';
import * as XLSX from 'xlsx';

/**
 * Parse a spreadsheet/CSV/text/JSON buffer into a structured { columns, rows } timetable.
 * Returns null if the file format is binary without tabular text (e.g. PDF/image).
 */
export function parseScheduleFromBuffer(buffer, originalName = '') {
  if (!buffer || buffer.length === 0) return null;

  const ext = path.extname(originalName).toLowerCase();

  try {
    if (['.csv', '.xlsx', '.xls', '.ods'].includes(ext)) {
      const workbook = XLSX.read(buffer, { type: 'buffer', raw: false });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) return null;
      const matrix = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], {
        header: 1,
        defval: '',
        blankrows: false,
      });
      return normalizeMatrix(matrix);
    }

    if (ext === '.json') {
      const parsed = JSON.parse(buffer.toString('utf8'));
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
        const columns = Object.keys(parsed[0]);
        const rows = parsed.map((obj) => columns.map((col) => String(obj[col] ?? '')));
        return normalizeMatrix([columns, ...rows]);
      }
      if (parsed && Array.isArray(parsed.columns) && Array.isArray(parsed.rows)) {
        return normalizeMatrix([parsed.columns, ...parsed.rows]);
      }
      return null;
    }

    if (['.txt', '.tsv', '.md'].includes(ext)) {
      const text = buffer.toString('utf8').trim();
      if (!text) return null;
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !/^[-|:\s]+$/.test(l));
      if (lines.length < 2) return null;

      const delimiter = lines[0].includes('|')
        ? '|'
        : lines[0].includes('\t')
          ? '\t'
          : ',';

      const matrix = lines.map((line) =>
        line
          .split(delimiter)
          .map((cell) => cell.trim())
          .filter((_, idx, arr) =>
            delimiter === '|' ? idx !== 0 && idx !== arr.length - 1 || cell !== '' : true
          )
      );
      return normalizeMatrix(matrix);
    }
  } catch (err) {
    console.warn('Schedule document parse warning:', err.message);
    return null;
  }

  return null;
}

function normalizeMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length < 2) return null;

  const cleaned = matrix
    .map((row) => (Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []))
    .filter((row) => row.some((cell) => cell !== ''));

  if (cleaned.length < 2) return null;

  const maxCols = Math.max(...cleaned.map((r) => r.length));
  if (maxCols === 0) return null;

  const columns = Array.from({ length: maxCols }, (_, i) => cleaned[0][i] || `Column ${i + 1}`);
  const rows = cleaned.slice(1).map((r) =>
    Array.from({ length: maxCols }, (_, i) => r[i] || '—')
  );

  return { columns, rows };
}
