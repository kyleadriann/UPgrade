import { describe, expect, it } from 'vitest';
import {
  computeLatinHonorsPlan,
  computeTranscriptSummary,
  solvePlannedCourseTarget,
} from '../calculator';
import type { TranscriptState } from '../types';
import { formatGwa, getAcademicStanding, getMinRegularLoad } from '../upRules';
import {
  getCalendarSeason,
  isDecemberDate,
  isFebFairDate,
  isValentinesDay,
} from '../../config/seasonalConfig';
import { isDecemberDate as isDecemberReexport } from '../../hooks/usePaskoMode';

function makeBaseState(semesters: TranscriptState['semesters'], whatIfEnabled = false): TranscriptState {
  return {
    version: 1,
    semesters,
    curriculumMode: 'remaining',
    remainingUnitsInput: 15,
    totalCurriculumUnits: 145,
    whatIfEnabled,
  };
}

describe('Academic Standing boundary rules', () => {
  it('classifies every UP Code Art. 381-383 threshold accurately', () => {
    expect(getAcademicStanding(1.0)).toBe('University Scholar');
    expect(getAcademicStanding(1.45)).toBe('University Scholar');
    expect(getAcademicStanding(1.4501)).toBe('College Scholar');
    expect(getAcademicStanding(1.75)).toBe('College Scholar');
    expect(getAcademicStanding(1.7501)).toBe('Honor Roll');
    expect(getAcademicStanding(2.0)).toBe('Honor Roll');
    expect(getAcademicStanding(2.0001)).toBe('Good Standing');
    expect(formatGwa(1.0)).toBe('1.00');
    expect(formatGwa(1.46875)).toBe('1.47');
    expect(formatGwa(1.4272)).toBe('1.43');
    expect(formatGwa(null)).toBe('—');
    expect(getAcademicStanding(3.0)).toBe('Good Standing');
    expect(getAcademicStanding(3.0001)).toBe('Needs Improvement');
    expect(getAcademicStanding(null)).toBeNull();
  });

  it('applies OVPAA Memo 2022-09 12-unit regular load for AY 2020-2021 and 2021-2022', () => {
    expect(getMinRegularLoad('2020-2021')).toBe(12);
    expect(getMinRegularLoad('2021-2022')).toBe(12);
    expect(getMinRegularLoad('2022-2023')).toBe(15);
    expect(getMinRegularLoad('2024-2025')).toBe(15);
  });
});

describe('UP GWA, Exclusions, and SP/Thesis Carry-Over', () => {
  it('excludes HK/PE, NSTP, Residency, and qualitative grades from GWA and CWAG', () => {
    const state = makeBaseState([
      {
        id: 'sem-1',
        academicYear: '2024-2025',
        term: '1st Sem',
        isPlanned: false,
        isUnderloadExempt: false,
        courses: [
          { id: 'c1', code: 'CMSC 11', type: 'Major/Core', units: 3, grade: '1.25', includeInCwag: true },
          { id: 'c2', code: 'KAS 1', type: 'GE Course', units: 3, grade: '1.75', includeInCwag: true },
          { id: 'c3', code: 'ELECT 1', type: 'Elective', units: 3, grade: 'P', includeInCwag: true },
          { id: 'c4', code: 'GE ELEC 1', type: 'GE Elective', units: 3, grade: 'INC', includeInCwag: true },
          { id: 'c5', code: 'COMM 10', type: 'GE Course', units: 3, grade: 'DRP', includeInCwag: true },
          { id: 'c6', code: 'HK 11', type: 'HK/PE', units: 2, grade: '1.00', includeInCwag: false },
          { id: 'c7', code: 'NSTP 1', type: 'NSTP', units: 3, grade: '1.00', includeInCwag: false },
          { id: 'c8', code: 'RES', type: 'Residency', units: 0, grade: 'S', includeInCwag: false },
        ],
      },
    ]);

    const summary = computeTranscriptSummary(state);
    const sem1 = summary.semesterSummaries['sem-1'];

    // Only c1 (3u * 1.25) + c2 (3u * 1.75) = 9.0 / 6 = 1.5000
    expect(sem1.gwa).toBe(1.5);
    expect(sem1.gwaUnits).toBe(6);
    expect(sem1.standing).toBe('College Scholar');
    expect(sem1.hasInc).toBe(true);
    // Enrolled academic non-DRP units: c1(3)+c2(3)+c3(3)+c4(3) = 12 < 15 => underloaded
    expect(sem1.academicEnrolledUnits).toBe(12);
    expect(sem1.isUnderloaded).toBe(true);
    expect(summary.official.cwag).toBe(1.5);
    expect(summary.official.nonGwaUnitsEarned).toBe(5); // HK 11 (2u) + NSTP 1 (3u)
  });

  it('applies SP/Thesis S-grade carry-over into passing thesis grade in CWAG (e.g. 3u S + 3u 1.75 = 6u of 1.75)', () => {
    const state = makeBaseState([
      {
        id: 'sem-1',
        academicYear: '2024-2025',
        term: '1st Sem',
        isPlanned: false,
        isUnderloadExempt: true,
        courses: [
          { id: 'c1', code: 'CMSC 123', type: 'Major/Core', units: 3, grade: '1.25', includeInCwag: true },
          { id: 'th1', code: 'CMSC 199', type: 'SP/Thesis', units: 3, grade: 'S', includeInCwag: true },
        ],
      },
      {
        id: 'sem-2',
        academicYear: '2024-2025',
        term: '2nd Sem',
        isPlanned: false,
        isUnderloadExempt: true,
        courses: [
          { id: 'th2', code: 'CMSC 199', type: 'SP/Thesis', units: 3, grade: '1.75', includeInCwag: true, linkPriorThesisS: true },
        ],
      },
    ]);

    const summary = computeTranscriptSummary(state);
    // CWAG = (3*1.25 + 6*1.75) / (3 + 6) = (3.75 + 10.5) / 9 = 14.25 / 9 = 1.5833
    expect(summary.official.cwagUnits).toBe(9);
    expect(summary.official.cwag).toBe(1.5833);
    expect(summary.semesterSummaries['sem-1'].courseMeta['th1'].isConsumedThesisS).toBe(true);
    expect(summary.semesterSummaries['sem-2'].courseMeta['th2'].carryOver?.carriedUnits).toBe(3);
    expect(summary.semesterSummaries['sem-2'].courseMeta['th2'].carryOver?.totalEffectiveUnits).toBe(6);

    // Unlinking removes carry-over
    state.semesters[1].courses[0].linkPriorThesisS = false;
    const unlinked = computeTranscriptSummary(state);
    // CWAG = (3*1.25 + 3*1.75) / 6 = 1.5000
    expect(unlinked.official.cwagUnits).toBe(6);
    expect(unlinked.official.cwag).toBe(1.5);
  });

  it('keeps official CWAG untouched during What-If Sandbox edits', () => {
    const state = makeBaseState(
      [
        {
          id: 'sem-1',
          academicYear: '2024-2025',
          term: '1st Sem',
          isPlanned: false,
          isUnderloadExempt: false,
          courses: [
            { id: 'c1', code: 'MATH 21', type: 'Major/Core', units: 4, grade: '2.00', includeInCwag: true },
          ],
        },
        {
          id: 'sem-2',
          academicYear: '2024-2025',
          term: '2nd Sem',
          isPlanned: true,
          isUnderloadExempt: false,
          courses: [
            { id: 'c2', code: 'MATH 22', type: 'Major/Core', units: 4, grade: '1.00', includeInCwag: true },
          ],
        },
      ],
      true
    );

    const summary = computeTranscriptSummary(state, { c1: '1.50' });
    expect(summary.official.cwag).toBe(2.0);
    // Projected includes c1 override (1.50 * 4) + planned c2 (1.00 * 4) = 1.25
    expect(summary.projected.cwag).toBe(1.25);
    expect(summary.hasWhatIfDelta).toBe(true);
  });
});

describe('Latin Honors Planner math', () => {
  it('calculates required averages and feasibility accurately', () => {
    // Completed 90 units at 1.4000 CWAG (weighted sum = 126). Remaining = 30 units (total 120u).
    const plan = computeLatinHonorsPlan(126, 90, 30);

    // Summa (1.20): (1.20 * 120 - 126) / 30 = (144 - 126) / 30 = 0.6000 => out_of_reach
    const summa = plan.tiers.find((t) => t.tier === 'Summa Cum Laude')!;
    expect(summa.status).toBe('out_of_reach');

    // Magna (1.45): (1.45 * 120 - 126) / 30 = (174 - 126) / 30 = 1.6000 => on_track
    const magna = plan.tiers.find((t) => t.tier === 'Magna Cum Laude')!;
    expect(magna.status).toBe('on_track');
    expect(magna.requiredAverage).toBe(1.6);

    // Cum Laude (1.75): (1.75 * 120 - 126) / 30 = (210 - 126) / 30 = 2.8000 => on_track
    const cum = plan.tiers.find((t) => t.tier === 'Cum Laude')!;
    expect(cum.status).toBe('on_track');
    expect(cum.requiredAverage).toBe(2.8);

    // Best case: (126 + 30*1.0) / 120 = 1.3000
    expect(plan.bestPossibleCwag).toBe(1.3);
    // Passing floor: (126 + 30*3.0) / 120 = 1.8000
    expect(plan.passingFloorCwag).toBe(1.8);
  });
});

describe('Planned-Course Target Grade Solver', () => {
  it('computes required average and single-course target across planned courses', () => {
    const semesters: TranscriptState['semesters'] = [
      {
        id: 'sem-1',
        academicYear: '2024-2025',
        term: '1st Sem',
        isPlanned: false,
        isUnderloadExempt: true,
        courses: [
          { id: 'c1', code: 'CMSC 11', type: 'Major/Core', units: 12, grade: '1.50', includeInCwag: true },
        ],
      },
      {
        id: 'sem-2',
        academicYear: '2024-2025',
        term: '2nd Sem',
        isPlanned: false,
        isUnderloadExempt: true,
        courses: [
          { id: 'p1', code: 'CMSC 123', type: 'Major/Core', units: 3, grade: 'PLANNED', includeInCwag: true },
          { id: 'p2', code: 'SAS 1', type: 'GE Elective', units: 3, grade: 'PLANNED', includeInCwag: true },
        ],
      },
    ];

    // Base: 12u * 1.50 = 18.0; Planned: 6u; Total: 18u.
    // Target Magna (1.45): 1.45 * 18 = 26.1 -> remaining sum = 8.1 -> avg = 8.1 / 6 = 1.3500
    const res = solvePlannedCourseTarget({
      orderedSemesters: semesters,
      baseWeightedSum: 18.0,
      baseCwagUnits: 12,
      whatIfEnabled: false,
      targetCutoff: 1.45,
      focusCourseId: 'p2',
      assumedOtherGrade: 1.25,
    });

    expect(res.totalPlannedUnits).toBe(6);
    expect(res.allCoursesRequiredAvg).toBe(1.35);
    expect(res.allCoursesNearestUpGrade).toBe(1.25);
    expect(res.allCoursesStatus).toBe('challenging');
    // Isolating p2 when p1 = 1.25 (3 * 1.25 = 3.75): (26.1 - 18.0 - 3.75) / 3 = 1.4500 -> nearest 1.25
    expect(res.focusResult?.requiredGrade).toBe(1.45);
    expect(res.focusResult?.nearestUpGrade).toBe(1.25);
  });

  it('handles out-of-reach targets and empty planned courses safely', () => {
    const semesters: TranscriptState['semesters'] = [
      {
        id: 'sem-1',
        academicYear: '2024-2025',
        term: '1st Sem',
        isPlanned: false,
        isUnderloadExempt: false,
        courses: [
          { id: 'c1', code: 'CMSC 11', type: 'Major/Core', units: 15, grade: '2.00', includeInCwag: true },
        ],
      },
    ];

    const emptyRes = solvePlannedCourseTarget({
      orderedSemesters: semesters,
      baseWeightedSum: 30,
      baseCwagUnits: 15,
      whatIfEnabled: false,
      targetCutoff: 1.45,
    });
    expect(emptyRes.allCoursesStatus).toBe('no_planned');
    expect(emptyRes.focusResult).toBeNull();

    // Add 3u planned course: even 1.00 gives (30 + 3) / 18 = 1.8333 > 1.20 -> out_of_reach
    semesters[0].courses.push({
      id: 'p1',
      code: 'CMSC 199',
      type: 'SP/Thesis',
      units: 3,
      grade: 'PLANNED',
      includeInCwag: true,
    });
    const hardRes = solvePlannedCourseTarget({
      orderedSemesters: semesters,
      baseWeightedSum: 30,
      baseCwagUnits: 15,
      whatIfEnabled: false,
      targetCutoff: 1.2,
    });
    expect(hardRes.allCoursesStatus).toBe('out_of_reach');
    expect(hardRes.allCoursesNearestUpGrade).toBeNull();
  });
});

describe('Seasonal date gates (Pasko & Feb Fair)', () => {
  it('enables Pasko only during December and removes it in all other months', () => {
    expect(isDecemberDate(new Date(2026, 11, 1))).toBe(true);
    expect(isDecemberDate(new Date(2026, 11, 13))).toBe(true);
    expect(isDecemberDate(new Date(2026, 11, 31))).toBe(true);
    expect(isDecemberReexport(new Date(2026, 11, 14))).toBe(true);
    expect(isDecemberDate(new Date(2027, 0, 1))).toBe(false);
    expect(isDecemberDate(new Date(2026, 10, 30))).toBe(false);
    expect(isDecemberDate(new Date(2027, 5, 15))).toBe(false);
  });

  it('activates Feb Fair only during Feb 8–16 and flags Feb 14 as Valentine’s Day', () => {
    expect(isFebFairDate(new Date(2027, 1, 7))).toBe(false);
    expect(isFebFairDate(new Date(2027, 1, 8))).toBe(true);
    expect(isFebFairDate(new Date(2027, 1, 14))).toBe(true);
    expect(isFebFairDate(new Date(2027, 1, 16))).toBe(true);
    expect(isFebFairDate(new Date(2027, 1, 17))).toBe(false);
    expect(isFebFairDate(new Date(2027, 2, 14))).toBe(false);

    expect(isValentinesDay(new Date(2027, 1, 14))).toBe(true);
    expect(isValentinesDay(new Date(2027, 1, 13))).toBe(false);

    expect(getCalendarSeason(new Date(2026, 11, 14))).toBe('pasko');
    expect(getCalendarSeason(new Date(2027, 1, 8))).toBe('febfair');
    expect(getCalendarSeason(new Date(2027, 1, 14))).toBe('febfair');
    expect(getCalendarSeason(new Date(2027, 1, 16))).toBe('febfair');
    expect(getCalendarSeason(new Date(2027, 1, 17))).toBe('none');
    expect(getCalendarSeason(new Date(2027, 5, 15))).toBe('none');
  });
});
