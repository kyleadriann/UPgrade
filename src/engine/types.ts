export type CourseType =
  | 'GE Course'
  | 'GE Elective'
  | 'Elective'
  | 'Major/Core'
  | 'SP/Thesis'
  | 'HK/PE'
  | 'NSTP'
  | 'Residency';

export type NumericalGrade =
  | '1.00'
  | '1.25'
  | '1.50'
  | '1.75'
  | '2.00'
  | '2.25'
  | '2.50'
  | '2.75'
  | '3.00'
  | '4.00'
  | '5.00';

export type QualitativeGrade =
  | 'P'
  | 'F'
  | 'S'
  | 'U'
  | 'INC'
  | 'DRP'
  | 'PLANNED';

export type GradeValue = NumericalGrade | QualitativeGrade;

export type TermType = '1st Sem' | '2nd Sem' | 'Midyear';

export interface Course {
  id: string;
  code: string;
  title?: string;
  type: CourseType;
  units: number;
  grade: GradeValue;
  /** Whether this academic course counts toward CWAG (always false for HK/PE, NSTP, Residency). */
  includeInCwag: boolean;
  /** For SP/Thesis courses with a passing numerical grade: auto-carry prior S units. Defaults to true. */
  linkPriorThesisS?: boolean;
}

export interface Semester {
  id: string;
  academicYear: string;
  term: TermType;
  isPlanned: boolean;
  isUnderloadExempt: boolean;
  courses: Course[];
}

export interface TranscriptState {
  version: 1;
  semesters: Semester[];
  curriculumMode: 'remaining' | 'total';
  remainingUnitsInput: number;
  totalCurriculumUnits: number;
  whatIfEnabled: boolean;
}

export type AcademicStandingTier =
  | 'University Scholar'
  | 'College Scholar'
  | 'Honor Roll'
  | 'Good Standing'
  | 'Needs Improvement';

export type LatinHonorTier =
  | 'Summa Cum Laude'
  | 'Magna Cum Laude'
  | 'Cum Laude';

export interface ThesisCarryOverInfo {
  carriedUnits: number;
  sourceCourseIds: string[];
  sourceLabels: string[];
  totalEffectiveUnits: number;
}

export interface CourseComputationMeta {
  effectiveGrade: GradeValue;
  isWhatIfModified: boolean;
  isCountedInSemGwa: boolean;
  isCountedInCwag: boolean;
  exclusionReason?: 'non-gwa-type' | 'qualitative-grade' | 'excluded-cwag' | 'planned';
  carryOver?: ThesisCarryOverInfo;
  isConsumedThesisS: boolean;
}

export interface SemesterSummary {
  semesterId: string;
  label: string;
  gwa: number | null;
  gwaUnits: number;
  weightedSum: number;
  academicEnrolledUnits: number;
  nonGwaUnits: number;
  totalDisplayedUnits: number;
  standing: AcademicStandingTier | null;
  minRegularLoad: number;
  isUnderloaded: boolean;
  hasConditionalOrFail: boolean;
  hasInc: boolean;
  courseMeta: Record<string, CourseComputationMeta>;
}

export interface CwagMetrics {
  cwag: number | null;
  weightedSum: number;
  cwagUnits: number;
  nonGwaUnitsEarned: number;
  totalAcademicUnitsPassed: number;
  latinHonor: LatinHonorTier | null;
  nextHonor: {
    tier: LatinHonorTier;
    cutoff: number;
    gap: number;
  } | null;
}

export type HonorFeasibilityStatus =
  | 'achieved'
  | 'on_track'
  | 'challenging'
  | 'out_of_reach'
  | 'no_units';

export interface LatinHonorTierResult {
  tier: LatinHonorTier;
  cutoff: number;
  requiredAverage: number | null;
  status: HonorFeasibilityStatus;
  headline: string;
  detail: string;
}

export interface LatinHonorsPlan {
  remainingUnits: number;
  currentCwag: number | null;
  currentCwagUnits: number;
  bestPossibleCwag: number | null;
  passingFloorCwag: number | null;
  tiers: LatinHonorTierResult[];
}

export interface UnitBreakdownItem {
  type: CourseType;
  units: number;
  isNonGwa: boolean;
  color: string;
}

export interface TrendPoint {
  semesterId: string;
  shortLabel: string;
  fullLabel: string;
  gwa: number;
  standing: AcademicStandingTier | null;
  isPlanned: boolean;
  units: number;
}

export interface TranscriptSummary {
  orderedSemesters: Semester[];
  semesterSummaries: Record<string, SemesterSummary>;
  official: CwagMetrics;
  projected: CwagMetrics;
  active: CwagMetrics;
  hasWhatIfDelta: boolean;
  underloadedSemesters: SemesterSummary[];
  unitsByType: UnitBreakdownItem[];
  trendPoints: TrendPoint[];
}
