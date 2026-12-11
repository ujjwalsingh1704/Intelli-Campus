import path from 'path';
import { createRequire } from 'module';
import * as XLSX from 'xlsx';

const require = createRequire(import.meta.url);
const pdfParseMod = require('pdf-parse');

async function extractPdfText(buffer) {
  if (typeof pdfParseMod === 'function') {
    const data = await pdfParseMod(buffer);
    return data?.text || '';
  }
  if (pdfParseMod?.PDFParse) {
    const parser = new pdfParseMod.PDFParse({ data: buffer });
    const data = await parser.getText();
    return data?.text || '';
  }
  return '';
}

/**
 * Parse a spreadsheet/CSV/text/JSON buffer into a structured { columns, rows } timetable.
 * Returns null if the file format is binary without tabular text (e.g. PDF/image).
 */
export function parseScheduleFromBuffer(buffer, originalName = '') {
  if (!buffer || buffer.length === 0) return null;

  const ext = path.extname(originalName).toLowerCase();

  try {
    if (['.csv', '.xlsx', '.xls', '.ods'].includes(ext)) {
      const workbook = XLSX.read(buffer, { type: 'buffer', raw: ext === '.csv' });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) return null;
      const matrix = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], {
        header: 1,
        defval: '',
        blankrows: false,
        raw: false,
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

/**
 * Extract structured course syllabus (code, title, description, prerequisites, COs, and 5 units)
 * from an uploaded PDF, TXT, MD, or JSON file.
 */
export async function parseCourseSyllabusFromBuffer(buffer, originalName = '') {
  if (!buffer || buffer.length === 0) return null;
  const ext = path.extname(originalName).toLowerCase();
  let rawText = '';

  if (ext === '.pdf') {
    const data = await pdfParse(buffer);
    rawText = data?.text || '';
  } else if (ext === '.json') {
    try {
      return JSON.parse(buffer.toString('utf8'));
    } catch {
      rawText = buffer.toString('utf8');
    }
  } else {
    rawText = buffer.toString('utf8');
  }

  const text = rawText.replace(/\r/g, '').trim();
  if (!text) return null;

  const pick = (regex) => {
    const m = text.match(regex);
    return m ? m[1].trim() : '';
  };

  const code =
    pick(/Course\s*Code\s*[:\-]\s*([A-Z0-9-]+)/i) ||
    pick(/\b(22[A-Z]{2,4}\d{2,3}[A-Z]?)\b/);
  const title = pick(/Course\s*Title\s*[:\-]\s*([^\n]+)/i);
  const academicYear = pick(/Academic\s*Year\s*[:\-]\s*([0-9_\-]+)/i);
  const semester = pick(/Semester\s*[:\-]\s*([A-Za-z0-9]+)/i);
  const batch = pick(/Batch\s*[:\-]\s*([A-Za-z0-9\s]+?)(?:\n|Start|$)/i);
  const prerequisites = pick(/Prerequisites?\s*[:\-]\s*([^\n]+)/i);

  const descMatch = text.match(
    /Course\s*Description\s*[:\-]\s*([\s\S]*?)(?:\n\s*(?:Prerequisites|Course\s*Outcomes|CO1|Unit\s*1|Module\s*1))/i
  );
  const description = descMatch ? descMatch[1].replace(/\n+/g, ' ').trim() : '';

  const coMatches = [...text.matchAll(/^(CO\s*\d+\s*[:\-].+)$/gim)].map((m) =>
    m[1].trim()
  );

  // Extract up to 5 Units / Modules
  const units = [];
  for (let i = 1; i <= 5; i++) {
    const nextNum = i + 1;
    const unitRegex = new RegExp(
      `(?:Unit|Module)\\s*${i}\\s*[:\\-]?\\s*([^\\n]*)\\n([\\s\\S]*?)(?=(?:Unit|Module)\\s*${nextNum}\\b|Slow\\s*Learners|Section\\s*A|$)`,
      'i'
    );
    const um = text.match(unitRegex);
    if (um) {
      units.push({
        id: `u${i}`,
        title: `Unit ${i}${um[1]?.trim() ? `: ${um[1].trim()}` : ''}`,
        meta: `Lecture Hours: 8 | CO: ${i}`,
        content: um[2].trim().slice(0, 1200),
      });
    } else {
      units.push({
        id: `u${i}`,
        title: `Unit ${i}`,
        meta: `Lecture Hours: 8 | CO: ${i}`,
        content: '',
      });
    }
  }

  return {
    code: code.toUpperCase(),
    title,
    academicYear,
    semester,
    batch,
    prerequisites,
    description,
    courseOutcomes: coMatches,
    units,
  };
}

function normalizeDateToISO(raw) {
  if (!raw) return '';
  const str = String(raw).trim();
  const iso = str.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = str.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  if (/^\d{5}(\.\d+)?$/.test(str)) {
    const serial = Number(str);
    if (serial > 30000 && serial < 70000) {
      return new Date(Math.round((serial - 25569) * 86400 * 1000)).toISOString().slice(0, 10);
    }
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return '';
}

function normalizeTimeTo24h(raw) {
  if (!raw) return '';
  const m = raw.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return '';
  let hh = Number(m[1]);
  const mm = m[2];
  const mer = m[3]?.toUpperCase();
  if (mer === 'PM' && hh < 12) hh += 12;
  if (mer === 'AM' && hh === 12) hh = 0;
  return `${String(hh).padStart(2, '0')}:${mm}`;
}

/**
 * Extract both tabular schedule and event metadata (title, description, date, time, venue, category, priority)
 * from any uploaded document (PDF, CSV, XLSX, TXT, MD, JSON).
 */
export async function parseEventDetailsFromBuffer(buffer, originalName = '') {
  const scheduleTable = parseScheduleFromBuffer(buffer, originalName);
  const ext = path.extname(originalName).toLowerCase();
  let rawText = '';

  try {
    if (ext === '.pdf') {
      rawText = await extractPdfText(buffer);
    } else if (['.csv', '.xlsx', '.xls', '.ods'].includes(ext) && scheduleTable) {
      rawText = [
        scheduleTable.columns.join(' '),
        ...scheduleTable.rows.map((r) => r.join(' ')),
      ].join('\n');
    } else {
      rawText = buffer.toString('utf8');
    }
  } catch {
    rawText = '';
  }

  const text = rawText.replace(/\r/g, '').trim();
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  const pick = (regex) => {
    const m = text.match(regex);
    return m ? m[1].trim() : '';
  };

  // If the uploaded CSV/XLSX has event metadata columns (e.g., "Event Title, Description, Date, Time, Venue, Priority, Category"),
  // map row 0 directly by header name instead of picking the header line as the title.
  const colIndex = {};
  if (scheduleTable?.columns?.length && scheduleTable?.rows?.length) {
    scheduleTable.columns.forEach((col, idx) => {
      const key = String(col || '').trim().toLowerCase();
      if (key) colIndex[key] = idx;
    });
  }
  const firstRow = scheduleTable?.rows?.[0] || [];
  const getCol = (...names) => {
    for (const name of names) {
      if (colIndex[name] !== undefined && firstRow[colIndex[name]] !== undefined) {
        const val = String(firstRow[colIndex[name]] || '').trim();
        if (val) return val;
      }
    }
    return '';
  };

  const title =
    getCol('event title', 'title', 'subject', 'circular', 'event') ||
    pick(/(?:Event\s*Title|Title|Subject|Circular)\s*[:\-]\s*([^\n]+)/i) ||
    lines.find((l) => l.length > 3 && !/^(date|time|venue|priority|category|event\s*title)/i.test(l)) ||
    path.basename(originalName, ext).replace(/[_-]+/g, ' ');

  const description =
    getCol('description', 'details', 'instructions', 'summary') ||
    pick(/(?:Description|Details|Instructions|Summary)\s*[:\-]\s*([^\n]+(?:\n(?![A-Z][a-z]+\s*:)[^\n]+)*)/i) ||
    lines.slice(1, 3).join(' ').slice(0, 300);

  const rawDate =
    getCol('date', 'exam date') ||
    pick(/(?:Date|Exam\s*Date|On)\s*[:\-]\s*([^\n]+)/i) ||
    pick(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})\b/);
  const date = normalizeDateToISO(rawDate);

  const rawTime =
    getCol('time', 'start time') ||
    pick(/(?:Start\s*Time|Time)\s*[:\-]\s*([^\n]+)/i) ||
    pick(/\b(\d{1,2}:\d{2}\s*(?:AM|PM)?)\b/i);
  const time = normalizeTimeTo24h(rawTime);

  const venue =
    getCol('venue', 'location', 'room', 'hall') ||
    pick(/(?:Venue|Location|Room|Hall)\s*[:\-]\s*([^\n]+)/i);

  const colCategory = getCol('category', 'type');
  let category = colCategory;
  if (!category) {
    if (/lab\s*exam/i.test(text)) category = 'Lab Exam';
    else if (/\bsee\b|semester\s*end/i.test(text)) category = 'SEE Exam';
    else if (/\bmse\b|exam|test/i.test(text)) category = 'Exams';
    else if (/hackathon/i.test(text)) category = 'Hackathon';
    else if (/placement/i.test(text)) category = 'Placement';
    else if (/class|lecture|revision/i.test(text)) category = 'Class';
  }

  const colPriority = getCol('priority');
  let priority = '';
  if (/^high$/i.test(colPriority)) priority = 'High';
  else if (/^medium$/i.test(colPriority)) priority = 'Medium';
  else if (/^low$/i.test(colPriority)) priority = 'Low';
  else if (/high\s*priority|urgent|mandatory/i.test(text)) priority = 'High';
  else if (/low\s*priority/i.test(text)) priority = 'Low';

  return {
    scheduleTable,
    extractedDetails: {
      title: title.slice(0, 140),
      description: description.trim(),
      date,
      time,
      venue,
      category,
      priority,
    },
  };
}
