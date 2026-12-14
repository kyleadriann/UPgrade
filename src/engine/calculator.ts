import type {
  Course,
  CourseComputationMeta,
  CourseType,
  CwagMetrics,
  GradeValue,
  LatinHonorTierResult,
  LatinHonorsPlan,
  Semester,
  SemesterSummary,
  TermType,
  ThesisCarryOverInfo,
  TranscriptState,
  TranscriptSummary,
  TrendPoint,
  UnitBreakdownItem,
} from './types';
import {
  COURSE_TYPES,
  LATIN_HONORS,
  PASSING_NUMERICAL_GRADES,
  getAcademicStanding,
  getLatinHonorForCwag,
  getMinRegularLoad,
  isDefaultNonGwaType,
  isPassingNumericalGrade,
  parseNumericalGrade,
  round4,
} from './upRules';

const TERM_ORDER: Record<TermType, number> = {
  '1st Sem': 0,
  '2nd Sem': 1,
  Midyear: 2,
};

function parseAcademicYearStart(ay: string): number {
  const match = ay.match(/^(\d{4})/);
  return match ? Number(match[1]) : 9999;
}

export function sortSemestersChronologically(semesters: Semester[]): Semester[] {
  return [...semesters].sort((a, b) => {
    const yearDiff = parseAcademicYearStart(a.academicYear) - parseAcademicYearStart(b.academicYear);
    if (yearDiff !== 0) return yearDiff;
    const termDiff = TERM_ORDER[a.term] - TERM_ORDER[b.term];
    if (termDiff !== 0) return termDiff;
    return a.id.localeCompare(b.id);
  });
}

export function formatSemesterLabel(semester: Pick<Semester, 'academicYear' | 'term'>): string {
  return `AY ${semester.academicYear} · ${semester.term}`;
}

export function formatSemesterShortLabel(semester: Pick<Semester, 'academicYear' | 'term'>): string {
  const shortAy = semester.academicYear.replace(/^20(\d{2})-20(\d{2})$/, '$1-$2');
  const shortTerm =
    semester.term === '1st Sem' ? '1S' : semester.term === '2nd Sem' ? '2S' : 'MY';
  return `${shortAy} ${shortTerm}`;
}

function normalizeCourseCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, ' ');
}

function getEffectiveGrade(
  course: Course,
  whatIfOverrides?: Record<string, GradeValue>
): { grade: GradeValue; isWhatIfModified: boolean } {
  if (whatIfOverrides && course.id in whatIfOverrides) {
    const override = whatIfOverrides[course.id];
    return {
      grade: override,
      isWhatIfModified: override !== course.grade,
    };
  }
  return { grade: course.grade, isWhatIfModified: false };
}

interface PendingThesisS {
  courseId: string;
  normalizedCode: string;
  label: string;
  units: number;
}

export interface ThesisResolutionResult {
  carryOverByCourseId: Record<string, ThesisCarryOverInfo>;
  consumedSCourseIds: Set<string>;
}

/**
 * Resolves UP's SP/Thesis S-grade carry-over rule across chronologically ordered semesters:
 * When an earlier SP/Thesis enrollment received 'S' (Satisfactory) and a later SP/Thesis
 * enrollment receives a passing numerical grade (1.00 - 3.00), the prior S units
 * combine into the passing grade's CWAG weight (e.g., 3u S + 3u 1.75 => 6u of 1.75).
 */
export function resolveThesisCarryOver(
  orderedSemesters: Semester[],
  options?: {
    includePlanned?: boolean;
    whatIfOverrides?: Record<string, GradeValue>;
  }
): ThesisResolutionResult {
  const includePlanned = options?.includePlanned ?? false;
  const overrides = options?.whatIfOverrides;
  const pendingS: PendingThesisS[] = [];
  const carryOverByCourseId: Record<string, ThesisCarryOverInfo> = {};
  const consumedSCourseIds = new Set<string>();

  for (const semester of orderedSemesters) {
    if (semester.isPlanned && !includePlanned) continue;

    for (const course of semester.courses) {
      if (course.type !== 'SP/Thesis' || !course.includeInCwag || course.units <= 0) {
        continue;
      }

      const { grade } = getEffectiveGrade(course, overrides);
      if (!includePlanned && grade === 'PLANNED') continue;

      if (grade === 'S') {
        pendingS.push({
          courseId: course.id,
          normalizedCode: normalizeCourseCode(course.code),
          label: course.code.trim() || formatSemesterShortLabel(semester),
          units: course.units,
        });
        continue;
      }

      if (isPassingNumericalGrade(grade) && course.linkPriorThesisS !== false && pendingS.length > 0) {
        const targetCode = normalizeCourseCode(course.code);
        // Prefer matching exact course code if any pending S courses share it; otherwise link all pending prior SP/Thesis S units
        const exactMatches =
          targetCode.length > 0
            ? pendingS.filter((p) => p.normalizedCode === targetCode)
            : [];
        const matched = exactMatches.length > 0 ? exactMatches : [...pendingS];

        if (matched.length > 0) {
          const matchedIds = new Set(matched.map((m) => m.courseId));
          const carriedUnits = matched.reduce((acc, m) => acc + m.units, 0);
          carryOverByCourseId[course.id] = {
            carriedUnits,
            sourceCourseIds: matched.map((m) => m.courseId),
            sourceLabels: matched.map((m) => `${m.label} (${m.units}u)`),
            totalEffectiveUnits: course.units + carriedUnits,
          };
          for (const id of matchedIds) {
            consumedSCourseIds.add(id);
          }
          // Remove consumed entries from pendingS
          for (let i = pendingS.length - 1; i >= 0; i--) {
            if (matchedIds.has(pendingS[i].courseId)) {
              pendingS.splice(i, 1);
            }
          }
        }
      }
    }
  }

  return { carryOverByCourseId, consumedSCourseIds };
}

export function computeSemesterSummary(
  semester: Semester,
  thesisResolution: ThesisResolutionResult,
  options?: {
    includePlanned?: boolean;
    whatIfOverrides?: Record<string, GradeValue>;
  }
): SemesterSummary {
  const includePlanned = options?.includePlanned ?? false;
  const overrides = options?.whatIfOverrides;

  let weightedSum = 0;
  let gwaUnits = 0;
  let academicEnrolledUnits = 0;
  let nonGwaUnits = 0;
  let totalDisplayedUnits = 0;
  let hasConditionalOrFail = false;
  let hasInc = false;

  const courseMeta: Record<string, CourseComputationMeta> = {};

  for (const course of semester.courses) {
    const units = Number.isFinite(course.units) && course.units > 0 ? course.units : 0;
    const { grade, isWhatIfModified } = getEffectiveGrade(course, overrides);
    const isNonGwaType = isDefaultNonGwaType(course.type);
    const numericGrade = parseNumericalGrade(grade);
    const isConsumedThesisS = thesisResolution.consumedSCourseIds.has(course.id);
    const carryOver = thesisResolution.carryOverByCourseId[course.id];

    if (grade !== 'DRP') {
      totalDisplayedUnits += units;
    }

    if (isNonGwaType) {
      if (grade !== 'DRP' && grade !== 'U' && grade !== 'F' && grade !== '5.00') {
        nonGwaUnits += units;
      }
      courseMeta[course.id] = {
        effectiveGrade: grade,
        isWhatIfModified,
        isCountedInSemGwa: false,
        isCountedInCwag: false,
        exclusionReason: 'non-gwa-type',
        isConsumedThesisS,
      };
      continue;
    }

    // Academic course (not HK/PE, NSTP, or Residency)
    if (grade !== 'DRP') {
      academicEnrolledUnits += units;
    }
    if (grade === '4.00' || grade === '5.00') {
      hasConditionalOrFail = true;
    }
    if (grade === 'INC') {
      hasInc = true;
    }

    if (numericGrade === null) {
      courseMeta[course.id] = {
        effectiveGrade: grade,
        isWhatIfModified,
        isCountedInSemGwa: false,
        isCountedInCwag: false,
        exclusionReason: grade === 'PLANNED' ? 'planned' : 'qualitative-grade',
        isConsumedThesisS,
      };
      continue;
    }

    // Numerical grade on an academic course counts in Semestral GWA
    const canProjectTerm = includePlanned || !semester.isPlanned;
    if (units > 0 && canProjectTerm) {
      weightedSum += numericGrade * units;
      gwaUnits += units;
    }

    const countsInCwag = course.includeInCwag && units > 0 && canProjectTerm;

    courseMeta[course.id] = {
      effectiveGrade: grade,
      isWhatIfModified,
      isCountedInSemGwa: units > 0 && canProjectTerm,
      isCountedInCwag: countsInCwag,
      exclusionReason: !canProjectTerm
        ? 'planned'
        : !course.includeInCwag
          ? 'excluded-cwag'
          : undefined,
      carryOver,
      isConsumedThesisS,
    };
  }

  const gwa = gwaUnits > 0 ? round4(weightedSum / gwaUnits) : null;
  const standing = getAcademicStanding(gwa);
  const minRegularLoad = getMinRegularLoad(semester.academicYear);
  const isUnderloaded =
    semester.term !== 'Midyear' &&
    !semester.isUnderloadExempt &&
    !semester.isPlanned &&
    academicEnrolledUnits > 0 &&
    academicEnrolledUnits < minRegularLoad;

  return {
    semesterId: semester.id,
    label: formatSemesterLabel(semester),
    gwa,
    gwaUnits,
    weightedSum,
    academicEnrolledUnits,
    nonGwaUnits,
    totalDisplayedUnits,
    standing,
    minRegularLoad,
    isUnderloaded,
    hasConditionalOrFail,
    hasInc,
    courseMeta,
  };
}

function computeCwagMetrics(
  orderedSemesters: Semester[],
  semesterSummaries: Record<string, SemesterSummary>,
  thesisResolution: ThesisResolutionResult,
  options?: {
    includePlanned?: boolean;
    whatIfOverrides?: Record<string, GradeValue>;
  }
): CwagMetrics {
  const includePlanned = options?.includePlanned ?? false;
  const overrides = options?.whatIfOverrides;

  let weightedSum = 0;
  let cwagUnits = 0;
  let nonGwaUnitsEarned = 0;
  let totalAcademicUnitsPassed = 0;

  for (const semester of orderedSemesters) {
    const semSummary = semesterSummaries[semester.id];
    const allowTerm = includePlanned || !semester.isPlanned;
    if (!allowTerm) continue;

    nonGwaUnitsEarned += semSummary.nonGwaUnits;

    for (const course of semester.courses) {
      const units = Number.isFinite(course.units) && course.units > 0 ? course.units : 0;
      if (units <= 0) continue;

      const { grade } = getEffectiveGrade(course, overrides);
      if (isDefaultNonGwaType(course.type)) continue;

      const numericGrade = parseNumericalGrade(grade);
      if (isPassingNumericalGrade(grade) || grade === 'P' || grade === 'S') {
        totalAcademicUnitsPassed += units;
      }

      if (numericGrade !== null && course.includeInCwag) {
        const carried = thesisResolution.carryOverByCourseId[course.id]?.carriedUnits ?? 0;
        const effectiveUnits = units + carried;
        weightedSum += numericGrade * effectiveUnits;
        cwagUnits += effectiveUnits;
      }
    }
  }

  const cwag = cwagUnits > 0 ? round4(weightedSum / cwagUnits) : null;
  const latinHonor = getLatinHonorForCwag(cwag);

  let nextHonor: CwagMetrics['nextHonor'] = null;
  if (cwag !== null) {
    if (cwag > 1.75) {
      nextHonor = {
        tier: 'Cum Laude',
        cutoff: 1.75,
        gap: round4(cwag - 1.75),
      };
    } else if (cwag > 1.45) {
      nextHonor = {
        tier: 'Magna Cum Laude',
        cutoff: 1.45,
        gap: round4(cwag - 1.45),
      };
    } else if (cwag > 1.2) {
      nextHonor = {
        tier: 'Summa Cum Laude',
        cutoff: 1.2,
        gap: round4(cwag - 1.2),
      };
    }
  }

  return {
    cwag,
    weightedSum,
    cwagUnits,
    nonGwaUnitsEarned,
    totalAcademicUnitsPassed,
    latinHonor,
    nextHonor,
  };
}

export function computeTranscriptSummary(
  state: TranscriptState,
  whatIfOverrides?: Record<string, GradeValue>
): TranscriptSummary {
  const orderedSemesters = sortSemestersChronologically(state.semesters);

  // 1. Official summary (no planned semesters, no What-If overrides)
  const officialThesis = resolveThesisCarryOver(orderedSemesters, { includePlanned: false });
  const officialSemSummaries: Record<string, SemesterSummary> = {};
  for (const sem of orderedSemesters) {
    officialSemSummaries[sem.id] = computeSemesterSummary(sem, officialThesis, {
      includePlanned: false,
    });
  }
  const official = computeCwagMetrics(orderedSemesters, officialSemSummaries, officialThesis, {
    includePlanned: false,
  });

  // 2. Projected summary (includes planned semesters + What-If overrides if enabled)
  const activeOverrides = state.whatIfEnabled ? whatIfOverrides : undefined;
  const projectedThesis = resolveThesisCarryOver(orderedSemesters, {
    includePlanned: true,
    whatIfOverrides: activeOverrides,
  });
  const activeSemSummaries: Record<string, SemesterSummary> = {};
  for (const sem of orderedSemesters) {
    activeSemSummaries[sem.id] = computeSemesterSummary(sem, projectedThesis, {
      includePlanned: state.whatIfEnabled || sem.isPlanned,
      whatIfOverrides: activeOverrides,
    });
  }

  const projected = computeCwagMetrics(orderedSemesters, activeSemSummaries, projectedThesis, {
    includePlanned: true,
    whatIfOverrides: activeOverrides,
  });

  const active = state.whatIfEnabled ? projected : official;
  const hasWhatIfDelta =
    state.whatIfEnabled &&
    (official.cwag !== projected.cwag ||
      official.cwagUnits !== projected.cwagUnits ||
      Object.keys(whatIfOverrides ?? {}).some((id) => {
        const course = orderedSemesters.flatMap((s) => s.courses).find((c) => c.id === id);
        return course && whatIfOverrides?.[id] !== course.grade;
      }));

  // 3. Underload checks (official regular semesters)
  const underloadedSemesters = orderedSemesters
    .map((sem) => officialSemSummaries[sem.id])
    .filter((sum) => sum.isUnderloaded);

  // 4. Course-type breakdown across active semesters
  const unitsMap = new Map<CourseType, number>();
  for (const meta of COURSE_TYPES) {
    unitsMap.set(meta.type, 0);
  }
  for (const sem of orderedSemesters) {
    if (sem.isPlanned && !state.whatIfEnabled) continue;
    for (const course of sem.courses) {
      const { grade } = getEffectiveGrade(course, activeOverrides);
      if (grade === 'DRP' || grade === 'PLANNED') continue;
      const units = Number.isFinite(course.units) && course.units > 0 ? course.units : 0;
      unitsMap.set(course.type, (unitsMap.get(course.type) ?? 0) + units);
    }
  }
  const unitsByType: UnitBreakdownItem[] = COURSE_TYPES.map((meta) => ({
    type: meta.type,
    units: unitsMap.get(meta.type) ?? 0,
    isNonGwa: meta.isDefaultNonGwa,
    color: meta.color,
  })).filter((item) => item.units > 0);

  // 5. Trend series (include official semesters with GWA, plus planned ones if they have numerical grades)
  const trendPoints: TrendPoint[] = [];
  for (const sem of orderedSemesters) {
    const sum = activeSemSummaries[sem.id];
    if (sum.gwa !== null) {
      trendPoints.push({
        semesterId: sem.id,
        shortLabel: formatSemesterShortLabel(sem),
        fullLabel: sum.label,
        gwa: sum.gwa,
        standing: sum.standing,
        isPlanned: sem.isPlanned,
        units: sum.gwaUnits,
      });
    }
  }

  return {
    orderedSemesters,
    semesterSummaries: activeSemSummaries,
    official,
    projected,
    active,
    hasWhatIfDelta,
    underloadedSemesters,
    unitsByType,
    trendPoints,
  };
}

export function computeLatinHonorsPlan(
  weightedSum: number,
  cwagUnits: number,
  remainingUnits: number
): LatinHonorsPlan {
  const safeRemaining = Math.max(0, Number.isFinite(remainingUnits) ? remainingUnits : 0);
  const currentCwag = cwagUnits > 0 ? round4(weightedSum / cwagUnits) : null;
  const totalUnits = cwagUnits + safeRemaining;

  const bestPossibleCwag =
    totalUnits > 0 ? round4((weightedSum + safeRemaining * 1.0) / totalUnits) : null;
  const passingFloorCwag =
    totalUnits > 0 ? round4((weightedSum + safeRemaining * 3.0) / totalUnits) : null;

  const tiers: LatinHonorTierResult[] = LATIN_HONORS.map((rule) => {
    if (totalUnits <= 0) {
      return {
        tier: rule.tier,
        cutoff: rule.cutoff,
        requiredAverage: null,
        status: 'no_units',
        headline: 'Add courses or units',
        detail: 'Enter your completed courses or remaining units to compute a target.',
      };
    }

    if (safeRemaining <= 0) {
      const qualified = currentCwag !== null && currentCwag <= rule.cutoff;
      return {
        tier: rule.tier,
        cutoff: rule.cutoff,
        requiredAverage: null,
        status: qualified ? 'achieved' : 'out_of_reach',
        headline: qualified ? 'Qualified at current CWAG' : 'Cutoff missed',
        detail: qualified
          ? `Your CWAG (${currentCwag!.toFixed(2)}) meets ≤ ${rule.cutoff.toFixed(2)}.`
          : `Requires ≤ ${rule.cutoff.toFixed(2)} with 0 remaining units.`,
      };
    }

    const rawRequired = (rule.cutoff * totalUnits - weightedSum) / safeRemaining;
    const reqRounded = round4(rawRequired);

    if (rawRequired < 1.0 - 1e-6) {
      return {
        tier: rule.tier,
        cutoff: rule.cutoff,
        requiredAverage: reqRounded,
        status: 'out_of_reach',
        headline: `Out of reach (needs ${reqRounded.toFixed(2)})`,
        detail: `Even with straight 1.00s across ${safeRemaining}u, best CWAG is ${bestPossibleCwag?.toFixed(2)}.`,
      };
    }

    if (rawRequired >= 3.0 - 1e-6) {
      return {
        tier: rule.tier,
        cutoff: rule.cutoff,
        requiredAverage: Math.min(3.0, reqRounded),
        status: 'achieved',
        headline: 'Secured with passing grades',
        detail: `Passing all ${safeRemaining}u (≤ 3.00) keeps CWAG ≤ ${rule.cutoff.toFixed(2)}.`,
      };
    }

    const clampedReq = Math.max(1.0, reqRounded);
    const status = clampedReq >= 1.5 ? 'on_track' : 'challenging';

    return {
      tier: rule.tier,
      cutoff: rule.cutoff,
      requiredAverage: clampedReq,
      status,
      headline: `Need ≤ ${clampedReq.toFixed(2)} avg`,
      detail: `Maintain a ${clampedReq.toFixed(2)} average across your remaining ${safeRemaining} academic units.`,
    };
  });

  return {
    remainingUnits: safeRemaining,
    currentCwag,
    currentCwagUnits: cwagUnits,
    bestPossibleCwag,
    passingFloorCwag,
    tiers,
  };
}

export interface PlannedCourseEntry {
  id: string;
  code: string;
  units: number;
  semesterLabel: string;
}

export type TargetSolverStatus =
  | 'achieved'
  | 'achievable'
  | 'challenging'
  | 'out_of_reach'
  | 'no_planned';

export interface PlannedTargetSolution {
  plannedCourses: PlannedCourseEntry[];
  totalPlannedUnits: number;
  allCoursesRequiredAvg: number | null;
  allCoursesNearestUpGrade: number | null;
  allCoursesStatus: TargetSolverStatus;
  focusResult: {
    course: PlannedCourseEntry;
    otherUnits: number;
    assumedOtherGrade: number;
    requiredGrade: number;
    nearestUpGrade: number | null;
    status: TargetSolverStatus;
  } | null;
}

function classifyRequiredGrade(required: number): TargetSolverStatus {
  if (required < 1.0 - 1e-6) return 'out_of_reach';
  if (required >= 3.0 - 1e-6) return 'achieved';
  return required >= 1.5 ? 'achievable' : 'challenging';
}

function snapToEasierUpPassingGrade(required: number): number | null {
  if (required < 1.0 - 1e-6) return null;
  // Return the easiest (highest numerical) UP grade that still meets <= required
  for (let i = PASSING_NUMERICAL_GRADES.length - 1; i >= 0; i--) {
    const g = PASSING_NUMERICAL_GRADES[i];
    if (g <= required + 1e-6) return g;
  }
  return 1.0;
}

/**
 * Solves for the required average grade across unresolved planned/in-progress courses
 * (and optionally isolates a single course assuming a chosen average on the remaining ones).
 */
export function solvePlannedCourseTarget(params: {
  orderedSemesters: Semester[];
  baseWeightedSum: number;
  baseCwagUnits: number;
  whatIfEnabled: boolean;
  whatIfOverrides?: Record<string, GradeValue>;
  targetCutoff: number;
  focusCourseId?: string;
  assumedOtherGrade?: number;
}): PlannedTargetSolution {
  const {
    orderedSemesters,
    baseWeightedSum,
    baseCwagUnits,
    whatIfEnabled,
    whatIfOverrides,
    targetCutoff,
    focusCourseId,
    assumedOtherGrade = 1.5,
  } = params;

  const plannedCourses: PlannedCourseEntry[] = [];
  for (const sem of orderedSemesters) {
    const semLabel = formatSemesterShortLabel(sem);
    for (const course of sem.courses) {
      if (course.units <= 0 || isDefaultNonGwaType(course.type) || !course.includeInCwag) {
        continue;
      }
      const { grade } = getEffectiveGrade(course, whatIfEnabled ? whatIfOverrides : undefined);
      const isUnresolvedPlanned =
        grade === 'PLANNED' || (sem.isPlanned && !whatIfEnabled);

      if (isUnresolvedPlanned) {
        plannedCourses.push({
          id: course.id,
          code: course.code.trim() || 'Untitled Course',
          units: course.units,
          semesterLabel: semLabel,
        });
      }
    }
  }

  const totalPlannedUnits = plannedCourses.reduce((acc, c) => acc + c.units, 0);
  if (plannedCourses.length === 0 || totalPlannedUnits <= 0) {
    return {
      plannedCourses: [],
      totalPlannedUnits: 0,
      allCoursesRequiredAvg: null,
      allCoursesNearestUpGrade: null,
      allCoursesStatus: 'no_planned',
      focusResult: null,
    };
  }

  const combinedUnits = baseCwagUnits + totalPlannedUnits;
  const rawAvg = (targetCutoff * combinedUnits - baseWeightedSum) / totalPlannedUnits;
  const allCoursesRequiredAvg = round4(rawAvg);
  const allCoursesNearestUpGrade = snapToEasierUpPassingGrade(rawAvg);
  const allCoursesStatus = classifyRequiredGrade(rawAvg);

  const focusCourse =
    (focusCourseId && plannedCourses.find((c) => c.id === focusCourseId)) ||
    plannedCourses[0];

  const otherUnits = Math.max(0, totalPlannedUnits - focusCourse.units);
  const rawFocus =
    (targetCutoff * combinedUnits - (baseWeightedSum + assumedOtherGrade * otherUnits)) /
    focusCourse.units;

  return {
    plannedCourses,
    totalPlannedUnits,
    allCoursesRequiredAvg,
    allCoursesNearestUpGrade,
    allCoursesStatus,
    focusResult: {
      course: focusCourse,
      otherUnits,
      assumedOtherGrade,
      requiredGrade: round4(rawFocus),
      nearestUpGrade: snapToEasierUpPassingGrade(rawFocus),
      status: classifyRequiredGrade(rawFocus),
    },
  };
}
