import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { Timetable } from '../models/Timetable.js';
import { parseScheduleFromBuffer } from '../../../utils/documentParser.js';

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

const DAY_ROW_RE = /^(mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b/i;

const DAY_NAME_TO_KEY = {
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

function parseSlotTime(colHeader) {
  const str = String(colHeader || '').trim();
  const m = str.match(/(\d{1,2})[:.](\d{2})\s*(AM|PM)?/i);
  if (!m) return { timeLabel: str || 'TBD', hour: 99, minute: 0 };
  let hour = Number(m[1]);
  const minute = Number(m[2]);
  const mer = m[3]?.toUpperCase();
  if (mer === 'PM' && hour < 12) hour += 12;
  else if (mer === 'AM' && hour === 12) hour = 0;
  else if (!mer && hour >= 1 && hour <= 6) hour += 12;
  else if (mer === undefined && /pm/i.test(str) && hour < 12) hour += 12;
  const timeLabel = `${String(m[1]).padStart(2, '0')}:${String(minute).padStart(2, '0')}${mer ? ' ' + mer : ''}`;
  return { timeLabel, hour, minute };
}

function parseCellSubject(cellText) {
  const raw = String(cellText || '').trim();
  if (!raw || /^[-—]+$/.test(raw) || /^(break|lunch|free\s*slot|free)$/i.test(raw)) {
    return null;
  }
  const roomMatch = raw.match(/\(([^)]+)\)\s*$/);
  const room = roomMatch ? roomMatch[1].trim() : '';
  const withoutRoom = roomMatch ? raw.slice(0, roomMatch.index).trim() : raw;
  const codeMatch = withoutRoom.match(/^([0-9]{2}[A-Z]{2,5}[0-9A-Z]{1,4})\b[\s\-–:]*(.*)$/i);
  if (codeMatch) {
    return {
      code: codeMatch[1].toUpperCase(),
      title: (codeMatch[2] || codeMatch[1]).trim(),
      room,
    };
  }
  const parts = withoutRoom.split(/\s+[-–]\s+/);
  return {
    code: parts[0]?.slice(0, 14) || 'CLASS',
    title: withoutRoom,
    room,
  };
}

const GENERIC_TITLE_WORDS = new Set([
  'timetable', 'time', 'table', 'class', 'teacher', 'teachers', 'faculty', 'student', 'students',
  'weekly', 'schedule', 'teaching', 'odd', 'even', 'semester', 'sem', 'nmit', 'ece', 'cse', 'cs',
  'aiml', 'dept', 'department', 'academic', 'year', 'section', 'hod', 'ref', 'pdf', 'xlsx', 'xls',
  'csv', 'doc', 'intelli', 'campus', 'official', 'for', 'the', 'and', 'all', 'prof', 'mrs', 'miss',
]);

function extractNameTokens(text) {
  return String(text || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3 && !GENERIC_TITLE_WORDS.has(w));
}

function parseFacultySubjectMap(rawText) {
  const map = new Map();
  if (!rawText) return map;
  const lines = String(rawText)
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (DAY_ROW_RE.test(line)) continue;
    const m = line.match(/\b([0-9]{2}[A-Z]{2,5}[0-9A-Z]{1,4})\b/i);
    if (!m) continue;
    const code = m[1].toUpperCase();
    const nextLine = lines[i + 1];
    const shouldMergeNext =
      nextLine &&
      !DAY_ROW_RE.test(nextLine) &&
      !/\b[0-9]{2}[A-Z]{2,5}[0-9A-Z]{1,4}\b/i.test(nextLine);
    const combined = [line, shouldMergeNext ? nextLine : ''].join(' ');
    const prev = map.get(code) || '';
    map.set(code, `${prev} ${combined}`.trim());
  }
  return map;
}

export function extractDailyScheduleFromGrid(grid, rawText = '', nameHints = []) {
  if (!grid?.columns?.length || !grid?.rows?.length) return [];

  const subjectMap = parseFacultySubjectMap(rawText);
  const tokens = Array.from(new Set(nameHints.flatMap(extractNameTokens)));

  // Determine which subject codes/tokens belong to the requested faculty (if any token matches)
  const matchedCodes = new Set();
  const activeTokens = [];
  for (const tok of tokens) {
    let tokenMatched = false;
    for (const [code, text] of subjectMap.entries()) {
      if (text.toLowerCase().includes(tok)) {
        matchedCodes.add(code);
        tokenMatched = true;
      }
    }
    for (const row of grid.rows) {
      for (let c = 1; c < row.length; c++) {
        if (String(row[c] || '').toLowerCase().includes(tok)) {
          tokenMatched = true;
        }
      }
    }
    if (tokenMatched) activeTokens.push(tok);
  }

  const shouldFilterByFaculty = matchedCodes.size > 0 || activeTokens.length > 0;

  const days = [];
  for (const row of grid.rows) {
    const dayStr = String(row[0] || '').trim();
    const dayKey = DAY_NAME_TO_KEY[dayStr.toLowerCase()];
    if (!dayKey) continue;

    const slots = [];
    for (let c = 1; c < row.length; c++) {
      const colHeader = grid.columns[c] || '';
      if (/^(break|lunch)$/i.test(colHeader.trim())) continue;
      const rawCell = String(row[c] || '').trim();
      const parsedCell = parseCellSubject(rawCell);
      if (!parsedCell) continue;

      if (shouldFilterByFaculty) {
        const cellLower = rawCell.toLowerCase();
        const codeUpper = String(parsedCell.code || '').toUpperCase();
        const matchesCode = matchedCodes.has(codeUpper);
        const matchesToken = activeTokens.some((t) => cellLower.includes(t));
        if (!matchesCode && !matchesToken) continue;
      }

      const { timeLabel, hour, minute } = parseSlotTime(colHeader);
      slots.push({
        ...parsedCell,
        timeLabel,
        hour,
        minute,
      });
    }
    slots.sort((a, b) => (a.hour * 60 + a.minute) - (b.hour * 60 + b.minute));
    days.push({ day: dayStr, dayKey, slots });
  }
  return days;
}

function parseTimetableGridFromText(rawText) {
  if (!rawText) return null;
  const lines = rawText
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return null;

  const splitCols = (line) => {
    if (line.includes('|')) {
      return line.split('|').map((s) => s.trim()).filter(Boolean);
    }
    if (line.includes('\t')) {
      return line.split('\t').map((s) => s.trim()).filter(Boolean);
    }
    return line.split(/\s{2,}/).map((s) => s.trim()).filter(Boolean);
  };

  // Look for a header line (e.g., containing Day / Time / Period / 9:00)
  let headerIdx = lines.findIndex(
    (l) => /\bday\b/i.test(l) && (/\b\d{1,2}[:.]\d{2}\b/.test(l) || /period|slot|time/i.test(l))
  );

  const dayLines = lines.filter((l) => DAY_ROW_RE.test(l));
  if (dayLines.length >= 2) {
    const parsedRows = dayLines.map(splitCols).filter((r) => r.length >= 2);
    if (parsedRows.length >= 2) {
      const headerCols = headerIdx >= 0 ? splitCols(lines[headerIdx]) : [];
      const maxCols = Math.max(headerCols.length, ...parsedRows.map((r) => r.length));
      const columns =
        headerCols.length >= 2
          ? Array.from({ length: maxCols }, (_, i) => headerCols[i] || `Slot ${i}`)
          : ['Day', ...Array.from({ length: maxCols - 1 }, (_, i) => `Period ${i + 1}`)];

      const rows = parsedRows.map((r) =>
        Array.from({ length: maxCols }, (_, i) => r[i] || '—')
      );
      return { columns, rows };
    }
  }

  return null;
}

export const getTimetables = async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.userRole === 'student') {
      filter.targetRole = 'student';
    } else if (req.userRole === 'teacher') {
      filter.targetRole = 'teacher';
    }

    const items = await Timetable.find(filter)
      .select('-rawText')
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    const enriched = items.map((it) => ({
      ...it,
      dailySchedule:
        Array.isArray(it.dailySchedule) && it.dailySchedule.length > 0
          ? it.dailySchedule
          : extractDailyScheduleFromGrid(it.grid),
    }));

    res.json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const uploadTimetable = async (req, res) => {
  try {
    const { targetRole, title, subtitle } = req.body;

    if (!['student', 'teacher'].includes(targetRole)) {
      return res.status(400).json({ message: 'targetRole must be student or teacher' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a PDF timetable file' });
    }

    const ext = path.extname(req.file.originalname || '').toLowerCase();
    const allowedExts = ['.pdf', '.xlsx', '.xls', '.csv', '.jpg', '.jpeg', '.png'];
    if (!allowedExts.includes(ext)) {
      return res.status(400).json({ message: 'Supported formats: PDF, Excel (.xlsx/.xls/.csv), or JPG/JPEG/PNG' });
    }

    const uploadDir = path.resolve(process.cwd(), 'uploads', 'timetables');
    fs.mkdirSync(uploadDir, { recursive: true });
    const safeName = `${Date.now()}-${targetRole}-${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const fullPath = path.join(uploadDir, safeName);
    fs.writeFileSync(fullPath, req.file.buffer);

    let rawText = '';
    let grid = null;
    try {
      if (ext === '.pdf') {
        rawText = await extractPdfText(req.file.buffer);
        grid = parseTimetableGridFromText(rawText);
      } else if (['.xlsx', '.xls', '.csv'].includes(ext)) {
        grid = parseScheduleFromBuffer(req.file.buffer, req.file.originalname);
      }
    } catch {
      rawText = '';
      grid = null;
    }

    const dailySchedule = grid
      ? extractDailyScheduleFromGrid(grid, rawText, [title, subtitle, req.file.originalname])
      : [];

    // Deactivate previous active timetable for this role so only the latest one is active
    await Timetable.updateMany({ targetRole, isActive: true }, { $set: { isActive: false } });

    const created = await Timetable.create({
      targetRole,
      title:
        (title && title.trim()) ||
        (targetRole === 'student'
          ? 'Student Weekly Class Timetable'
          : 'Class Teacher Weekly Timetable'),
      subtitle: (subtitle && subtitle.trim()) || '',
      documentName: req.file.originalname,
      documentMimeType: req.file.mimetype || 'application/pdf',
      documentSize: `${Math.max(1, Math.round(req.file.size / 1024))} KB`,
      documentPath: fullPath,
      ...(grid ? { grid } : {}),
      ...(dailySchedule.length ? { dailySchedule } : {}),
      rawText,
      uploadedBy: req.userId,
      isActive: true,
    });

    const populated = await Timetable.findById(created._id)
      .select('-rawText')
      .populate('uploadedBy', 'name email role');

    res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const downloadTimetableDocument = async (req, res) => {
  try {
    const tt = await Timetable.findById(req.params.id);
    if (!tt) {
      return res.status(404).json({ message: 'Timetable not found' });
    }

    // Strict role isolation: students cannot access teacher timetables and vice versa
    if (req.userRole === 'student' && tt.targetRole !== 'student') {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (req.userRole === 'teacher' && tt.targetRole !== 'teacher') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!tt.documentPath || !fs.existsSync(tt.documentPath)) {
      return res.status(404).json({ message: 'Timetable PDF file not found on server' });
    }

    res.setHeader('Content-Type', tt.documentMimeType || 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(tt.documentName || 'timetable.pdf')}"`
    );
    fs.createReadStream(tt.documentPath).pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const deleteTimetable = async (req, res) => {
  try {
    const tt = await Timetable.findByIdAndDelete(req.params.id);
    if (!tt) {
      return res.status(404).json({ message: 'Timetable not found' });
    }
    if (tt.documentPath && fs.existsSync(tt.documentPath)) {
      try {
        fs.unlinkSync(tt.documentPath);
      } catch {
        // ignore file cleanup errors
      }
    }
    res.json({ message: 'Timetable deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};
