import type {
  Course,
  CourseType,
  GradeValue,
  Semester,
  TermType,
  TranscriptState,
} from './types';
import {
  ACADEMIC_YEARS,
  COURSE_TYPES,
  NUMERICAL_GRADES,
  QUALITATIVE_GRADES,
  isDefaultNonGwaType,
} from './upRules';

export interface ParsedPasteRow {
  id: string;
  code: string;
  title?: string;
  type: CourseType;
  units: number;
  grade: GradeValue;
  rawLine: string;
  warning?: string;
}

export interface SmartPasteResult {
  rows: ParsedPasteRow[];
  warnings: string[];
}

const VALID_NUMERICAL = new Set<string>(NUMERICAL_GRADES.map((g) => g.value));
const VALID_QUALITATIVE = new Set<string>(QUALITATIVE_GRADES.map((g) => g.value));
const COURSE_TYPE_SET = new Set<string>(COURSE_TYPES.map((c) => c.type));

const GE_PREFIXES = [
  'ARTS',
  'COMM',
  'ENG',
  'ETHICS',
  'FIL',
  'HIST',
  'HUM',
  'KAS',
  'MATH 10',
  'PHILO',
  'PI 100',
  'SAS',
  'SCI',
  'SOC SCI',
  'STS',
  'WIKA',
];

export function inferCourseType(code: string, hintText = ''): CourseType {
  const combined = `${code} ${hintText}`.toUpperCase().trim();
  if (/\b(HK|PE|PATHFIT)\b/.test(combined) || /^PE\s*\d/.test(combined) || /^HK\s*\d/.test(combined)) {
    return 'HK/PE';
  }
  if (/\b(NSTP|CWTS|ROTC|LTS)\b/.test(combined)) {
    return 'NSTP';
  }
  if (/\bRESIDENCY\b/.test(combined)) {
    return 'Residency';
  }
  if (/\b(THESIS|SP|199|200|190|SPECIAL PROBLEM)\b/.test(combined)) {
    return 'SP/Thesis';
  }
  if (/\bGE\s*ELECTIVE\b/.test(combined)) {
    return 'GE Elective';
  }
  if (/\bELECTIVE\b/.test(combined)) {
    return 'Elective';
  }
  for (const prefix of GE_PREFIXES) {
    if (combined.startsWith(prefix)) {
      return 'GE Course';
    }
  }
  return 'Major/Core';
}

export function normalizeGradeToken(token: string): GradeValue | null {
  const cleaned = token.trim().toUpperCase();
  if (!cleaned) return null;

  if (cleaned === 'PLANNED' || cleaned === 'TBD' || cleaned === 'IP' || cleaned === 'IN PROGRESS') {
    return 'PLANNED';
  }
  if (cleaned === 'DROP' || cleaned === 'DROPPED' || cleaned === 'DRP') {
    return 'DRP';
  }
  if (cleaned === 'PASSED' || cleaned === 'PASS') return 'P';
  if (cleaned === 'FAILED' || cleaned === 'FAIL') return 'F';
  if (VALID_QUALITATIVE.has(cleaned)) {
    return cleaned as GradeValue;
  }

  // Handle numeric forms like "1", "1.5", "1.75", "2.0"
  if (/^\d(\.\d{1,2})?$/.test(cleaned)) {
    const num = Number(cleaned);
    const formatted = num.toFixed(2);
    if (VALID_NUMERICAL.has(formatted)) {
      return formatted as GradeValue;
    }
  }

  return null;
}

function makeTempId(prefix: string, index: number): string {
  return `${prefix}-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Parses copied text from CRS, AMIS, SAIS, Excel, or plain lines like:
 * - "CMSC 123\tMajor/Core\t3\t1.50"
 * - "MATH 21   4.0   1.25"
 * - "PE 2 | HK/PE | 2 | P"
 */
export function parseSmartPaste(rawText: string): SmartPasteResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: ParsedPasteRow[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip obvious table headers
    if (/^(course|subject|code)\b/i.test(line) && /\b(units?|grade)\b/i.test(line)) {
      continue;
    }

    // Split by tab, pipe, comma, or 2+ spaces
    let parts = line.split(/\t|\|/).map((p) => p.trim()).filter(Boolean);
    if (parts.length < 2 && line.includes(',')) {
      parts = line.split(',').map((p) => p.trim()).filter(Boolean);
    }
    if (parts.length < 2) {
      parts = line.split(/\s{2,}/).map((p) => p.trim()).filter(Boolean);
    }
    // Fallback for single-space separated lines like "CMSC 123 3 1.50"
    if (parts.length < 2) {
      const tokens = line.split(/\s+/);
      if (tokens.length >= 3) {
        const last = tokens[tokens.length - 1];
        const secondLast = tokens[tokens.length - 2];
        const codePart = tokens.slice(0, tokens.length - 2).join(' ');
        parts = [codePart, secondLast, last];
      }
    }

    if (parts.length < 2) {
      warnings.push(`Line ${i + 1} skipped (unrecognized format): "${line}"`);
      continue;
    }

    // Extract grade (scan from right to left)
    let grade: GradeValue | null = null;
    let gradeIdx = -1;
    for (let j = parts.length - 1; j >= 0; j--) {
      const maybeGrade = normalizeGradeToken(parts[j]);
      if (maybeGrade) {
        grade = maybeGrade;
        gradeIdx = j;
        break;
      }
    }

    // Extract explicit course type if present
    let explicitType: CourseType | null = null;
    let typeIdx = -1;
    for (let j = 0; j < parts.length; j++) {
      if (j === gradeIdx) continue;
      if (COURSE_TYPE_SET.has(parts[j])) {
        explicitType = parts[j] as CourseType;
        typeIdx = j;
        break;
      }
    }

    // Extract units (number between 0 and 15, avoiding grade index)
    let units: number | null = null;
    let unitsIdx = -1;
    for (let j = parts.length - 1; j >= 0; j--) {
      if (j === gradeIdx || j === typeIdx) continue;
      const cleaned = parts[j].replace(/\s*(units?|u)\s*$/i, '').trim();
      if (/^\d+(\.\d+)?$/.test(cleaned)) {
        const val = Number(cleaned);
        if (val >= 0 && val <= 15) {
          units = val;
          unitsIdx = j;
          break;
        }
      }
    }

    const codeParts = parts.filter(
      (_, idx) => idx !== gradeIdx && idx !== typeIdx && idx !== unitsIdx
    );
    const code = (codeParts[0] ?? 'COURSE').slice(0, 40);
    const title = codeParts.length > 1 ? codeParts.slice(1).join(' ').slice(0, 80) : undefined;
    const type = explicitType ?? inferCourseType(code, title ?? line);

    let rowWarning: string | undefined;
    if (units === null) {
      units = 3;
      rowWarning = 'Units defaulted to 3';
    }
    if (grade === null) {
      grade = 'PLANNED';
      rowWarning = rowWarning
        ? `${rowWarning}; grade set to Planned`
        : 'Grade not detected, set to Planned';
    }

    rows.push({
      id: makeTempId('paste', i),
      code,
      title,
      type,
      units,
      grade,
      rawLine: line,
      warning: rowWarning,
    });
  }

  return { rows, warnings };
}

export function exportTranscriptJson(state: TranscriptState): string {
  return JSON.stringify(state, null, 2);
}

export function importTranscriptJson(rawJson: string): TranscriptState {
  const parsed = JSON.parse(rawJson) as Partial<TranscriptState>;
  if (!parsed || !Array.isArray(parsed.semesters)) {
    throw new Error('Invalid UPgrade backup file: missing semesters array.');
  }

  const semesters: Semester[] = parsed.semesters.map((sem, sIdx) => {
    const academicYear =
      typeof sem.academicYear === 'string' && sem.academicYear.trim()
        ? sem.academicYear.trim()
        : ACADEMIC_YEARS[5];
    const term: TermType =
      sem.term === '1st Sem' || sem.term === '2nd Sem' || sem.term === 'Midyear'
        ? sem.term
        : '1st Sem';
    const courses: Course[] = Array.isArray(sem.courses)
      ? sem.courses.map((c, cIdx) => {
          const type: CourseType = COURSE_TYPE_SET.has(c.type) ? c.type : 'Major/Core';
          const grade: GradeValue = normalizeGradeToken(String(c.grade ?? '')) ?? 'PLANNED';
          const units =
            typeof c.units === 'number' && Number.isFinite(c.units) && c.units >= 0
              ? c.units
              : 3;
          return {
            id: typeof c.id === 'string' && c.id ? c.id : makeTempId(`imp-${sIdx}`, cIdx),
            code: typeof c.code === 'string' ? c.code : '',
            title: typeof c.title === 'string' ? c.title : undefined,
            type,
            units,
            grade,
            includeInCwag: isDefaultNonGwaType(type)
              ? false
              : typeof c.includeInCwag === 'boolean'
                ? c.includeInCwag
                : true,
            linkPriorThesisS: c.linkPriorThesisS !== false,
          };
        })
      : [];

    return {
      id: typeof sem.id === 'string' && sem.id ? sem.id : makeTempId('sem', sIdx),
      academicYear,
      term,
      isPlanned: Boolean(sem.isPlanned),
      isUnderloadExempt: Boolean(sem.isUnderloadExempt),
      courses,
    };
  });

  return {
    version: 1,
    semesters,
    curriculumMode: parsed.curriculumMode === 'total' ? 'total' : 'remaining',
    remainingUnitsInput:
      typeof parsed.remainingUnitsInput === 'number' && parsed.remainingUnitsInput >= 0
        ? parsed.remainingUnitsInput
        : 30,
    totalCurriculumUnits:
      typeof parsed.totalCurriculumUnits === 'number' && parsed.totalCurriculumUnits > 0
        ? parsed.totalCurriculumUnits
        : 145,
    whatIfEnabled: Boolean(parsed.whatIfEnabled),
  };
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTranscriptCsv(state: TranscriptState): string {
  const headers = [
    'Academic Year',
    'Term',
    'Planned',
    'Underload Exempt',
    'Course Code',
    'Course Type',
    'Units',
    'Grade',
    'Include in CWAG',
  ];

  const lines = [headers.join(',')];
  for (const sem of state.semesters) {
    for (const c of sem.courses) {
      lines.push(
        [
          escapeCsvCell(sem.academicYear),
          escapeCsvCell(sem.term),
          escapeCsvCell(sem.isPlanned),
          escapeCsvCell(sem.isUnderloadExempt),
          escapeCsvCell(c.code),
          escapeCsvCell(c.type),
          escapeCsvCell(c.units),
          escapeCsvCell(c.grade),
          escapeCsvCell(c.includeInCwag),
        ].join(',')
      );
    }
  }
  return lines.join('\n');
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function importTranscriptCsv(csvText: string): Semester[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('CSV file needs a header row and at least one course row.');
  }

  const semMap = new Map<string, Semester>();
  const dataLines = lines.slice(1);

  dataLines.forEach((line, idx) => {
    const cols = splitCsvLine(line);
    if (cols.length < 8) return;

    const [ayRaw, termRaw, plannedRaw, exemptRaw, codeRaw, typeRaw, unitsRaw, gradeRaw, cwagRaw] =
      cols;
    const academicYear = ayRaw || '2024-2025';
    const term: TermType =
      termRaw === '1st Sem' || termRaw === '2nd Sem' || termRaw === 'Midyear'
        ? termRaw
        : '1st Sem';
    const isPlanned = plannedRaw?.toLowerCase() === 'true';
    const isUnderloadExempt = exemptRaw?.toLowerCase() === 'true';
    const type: CourseType = COURSE_TYPE_SET.has(typeRaw)
      ? (typeRaw as CourseType)
      : inferCourseType(codeRaw);
    const units = Number(unitsRaw) >= 0 ? Number(unitsRaw) : 3;
    const grade = normalizeGradeToken(gradeRaw) ?? 'PLANNED';
    const includeInCwag = isDefaultNonGwaType(type)
      ? false
      : cwagRaw?.toLowerCase() !== 'false';

    const key = `${academicYear}::${term}`;
    let sem = semMap.get(key);
    if (!sem) {
      sem = {
        id: makeTempId('csv-sem', semMap.size),
        academicYear,
        term,
        isPlanned,
        isUnderloadExempt,
        courses: [],
      };
      semMap.set(key, sem);
    }

    sem.courses.push({
      id: makeTempId('csv-c', idx),
      code: codeRaw || `COURSE ${idx + 1}`,
      type,
      units,
      grade,
      includeInCwag,
      linkPriorThesisS: true,
    });
  });

  if (semMap.size === 0) {
    throw new Error('No valid course rows were found in the CSV.');
  }

  return Array.from(semMap.values());
}
