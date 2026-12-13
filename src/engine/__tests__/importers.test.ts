import { describe, expect, it } from 'vitest';
import {
  exportTranscriptCsv,
  exportTranscriptJson,
  importTranscriptCsv,
  importTranscriptJson,
  parseSmartPaste,
} from '../importers';
import { createSampleTranscriptState } from '../sampleData';

describe('Smart Paste Parser', () => {
  it('parses CRS/AMIS/spreadsheet lines and infers UP course types', () => {
    const input = `
      Course\tUnits\tGrade
      CMSC 123\t3\t1.5
      KAS 1\t3\t1.25
      HK 12\t2\t1
      NSTP 1\t3\tP
      CS 199 | SP/Thesis | 3 | S
    `;
    const result = parseSmartPaste(input);
    expect(result.warnings).toHaveLength(0);
    expect(result.rows).toHaveLength(5);

    expect(result.rows[0]).toMatchObject({
      code: 'CMSC 123',
      type: 'Major/Core',
      units: 3,
      grade: '1.50',
    });
    expect(result.rows[1]).toMatchObject({
      code: 'KAS 1',
      type: 'GE Course',
      units: 3,
      grade: '1.25',
    });
    expect(result.rows[2]).toMatchObject({
      code: 'HK 12',
      type: 'HK/PE',
      units: 2,
      grade: '1.00',
    });
    expect(result.rows[3]).toMatchObject({
      code: 'NSTP 1',
      type: 'NSTP',
      units: 3,
      grade: 'P',
    });
    expect(result.rows[4]).toMatchObject({
      code: 'CS 199',
      type: 'SP/Thesis',
      units: 3,
      grade: 'S',
    });
  });
});

describe('JSON & CSV round-trips', () => {
  it('preserves semesters and courses through JSON and CSV export/import', () => {
    const sample = createSampleTranscriptState();

    const jsonStr = exportTranscriptJson(sample);
    const fromJson = importTranscriptJson(jsonStr);
    expect(fromJson.semesters).toHaveLength(sample.semesters.length);
    expect(fromJson.semesters[0].courses[0].code).toBe(sample.semesters[0].courses[0].code);

    const csvStr = exportTranscriptCsv(sample);
    const fromCsv = importTranscriptCsv(csvStr);
    expect(fromCsv).toHaveLength(sample.semesters.length);
    expect(fromCsv[3].courses.find((c) => c.code === 'CMSC 199')?.grade).toBe('S');
  });
});
