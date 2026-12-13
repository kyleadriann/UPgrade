import type {
  AcademicStandingTier,
  CourseType,
  GradeValue,
  LatinHonorTier,
  NumericalGrade,
  QualitativeGrade,
  TermType,
} from './types';

export interface CourseTypeMeta {
  type: CourseType;
  shortLabel: string;
  isDefaultNonGwa: boolean;
  color: string;
}

export const COURSE_TYPES: CourseTypeMeta[] = [
  { type: 'GE Course', shortLabel: 'GE', isDefaultNonGwa: false, color: '#132E54' },
  { type: 'GE Elective', shortLabel: 'GE Elec', isDefaultNonGwa: false, color: '#335628' },
  { type: 'Elective', shortLabel: 'Elective', isDefaultNonGwa: false, color: '#B43C25' },
  { type: 'Major/Core', shortLabel: 'Major', isDefaultNonGwa: false, color: '#7B1113' },
  { type: 'SP/Thesis', shortLabel: 'SP/Thesis', isDefaultNonGwa: false, color: '#F3AA2C' },
  { type: 'HK/PE', shortLabel: 'HK/PE', isDefaultNonGwa: true, color: '#014421' },
  { type: 'NSTP', shortLabel: 'NSTP', isDefaultNonGwa: true, color: '#565422' },
  { type: 'Residency', shortLabel: 'Residency', isDefaultNonGwa: true, color: '#6B6862' },
];

export const NON_GWA_COURSE_TYPES = new Set<CourseType>([
  'HK/PE',
  'NSTP',
  'Residency',
]);

export function isDefaultNonGwaType(type: CourseType): boolean {
  return NON_GWA_COURSE_TYPES.has(type);
}

export interface GradeMeta<T extends GradeValue> {
  value: T;
  label: string;
  description: string;
  numericValue?: number;
}

export const NUMERICAL_GRADES: GradeMeta<NumericalGrade>[] = [
  { value: '1.00', label: '1.00', description: 'Excellent', numericValue: 1.0 },
  { value: '1.25', label: '1.25', description: 'Excellent', numericValue: 1.25 },
  { value: '1.50', label: '1.50', description: 'Very Good', numericValue: 1.5 },
  { value: '1.75', label: '1.75', description: 'Very Good', numericValue: 1.75 },
  { value: '2.00', label: '2.00', description: 'Good', numericValue: 2.0 },
  { value: '2.25', label: '2.25', description: 'Good', numericValue: 2.25 },
  { value: '2.50', label: '2.50', description: 'Satisfactory', numericValue: 2.5 },
  { value: '2.75', label: '2.75', description: 'Satisfactory', numericValue: 2.75 },
  { value: '3.00', label: '3.00', description: 'Pass', numericValue: 3.0 },
  { value: '4.00', label: '4.00', description: 'Conditional', numericValue: 4.0 },
  { value: '5.00', label: '5.00', description: 'Fail', numericValue: 5.0 },
];

export const QUALITATIVE_GRADES: GradeMeta<QualitativeGrade>[] = [
  { value: 'P', label: 'P', description: 'Pass' },
  { value: 'S', label: 'S', description: 'Satisfactory' },
  { value: 'INC', label: 'INC', description: 'Incomplete' },
  { value: 'U', label: 'U', description: 'Unsatisfactory' },
  { value: 'F', label: 'F', description: 'Fail' },
  { value: 'DRP', label: 'DRP', description: 'Dropped' },
  { value: 'PLANNED', label: 'Planned', description: 'In Progress / Planned' },
];

const NUMERICAL_SET = new Set<string>(NUMERICAL_GRADES.map((g) => g.value));

export function isNumericalGrade(grade: GradeValue): grade is NumericalGrade {
  return NUMERICAL_SET.has(grade);
}

export function isPassingNumericalGrade(grade: GradeValue): boolean {
  if (!isNumericalGrade(grade)) return false;
  const num = Number(grade);
  return num >= 1.0 && num <= 3.0;
}

export function parseNumericalGrade(grade: GradeValue): number | null {
  return isNumericalGrade(grade) ? Number(grade) : null;
}

export interface StandingRule {
  tier: AcademicStandingTier;
  rangeLabel: string;
  maxInclusive: number | null;
  badgeVariant: 'gold' | 'maroon' | 'green' | 'blue' | 'amber';
}

export const ACADEMIC_STANDINGS: StandingRule[] = [
  {
    tier: 'University Scholar',
    rangeLabel: '≤ 1.4500',
    maxInclusive: 1.45,
    badgeVariant: 'gold',
  },
  {
    tier: 'College Scholar',
    rangeLabel: '> 1.4500 & ≤ 1.7500',
    maxInclusive: 1.75,
    badgeVariant: 'maroon',
  },
  {
    tier: 'Honor Roll',
    rangeLabel: '> 1.7500 & ≤ 2.0000',
    maxInclusive: 2.0,
    badgeVariant: 'green',
  },
  {
    tier: 'Good Standing',
    rangeLabel: '> 2.0000 & ≤ 3.0000',
    maxInclusive: 3.0,
    badgeVariant: 'blue',
  },
  {
    tier: 'Needs Improvement',
    rangeLabel: '> 3.0000',
    maxInclusive: null,
    badgeVariant: 'amber',
  },
];

export interface LatinHonorRule {
  tier: LatinHonorTier;
  cutoff: number;
  rangeLabel: string;
  badgeVariant: 'gold' | 'maroon' | 'green';
}

export const LATIN_HONORS: LatinHonorRule[] = [
  {
    tier: 'Summa Cum Laude',
    cutoff: 1.2,
    rangeLabel: '≤ 1.2000',
    badgeVariant: 'gold',
  },
  {
    tier: 'Magna Cum Laude',
    cutoff: 1.45,
    rangeLabel: '> 1.2000 & ≤ 1.4500',
    badgeVariant: 'maroon',
  },
  {
    tier: 'Cum Laude',
    cutoff: 1.75,
    rangeLabel: '> 1.4500 & ≤ 1.7500',
    badgeVariant: 'green',
  },
];

export const TERMS: TermType[] = ['1st Sem', '2nd Sem', 'Midyear'];

export const ACADEMIC_YEARS: string[] = [
  '2018-2019',
  '2019-2020',
  '2020-2021',
  '2021-2022',
  '2022-2023',
  '2023-2024',
  '2024-2025',
  '2025-2026',
  '2026-2027',
  '2027-2028',
  '2028-2029',
];

export const PANDEMIC_12_UNIT_YEARS = new Set(['2020-2021', '2021-2022']);

export const PASSING_NUMERICAL_GRADES = [
  1.0, 1.25, 1.5, 1.75, 2.0, 2.25, 2.5, 2.75, 3.0,
] as const;

export function getIskolarQuip(cwag: number | null, completionPct: number): string {
  if (cwag === null) return 'Ready for Sem 1';
  const rounded = round4(cwag);
  if (rounded <= 1.2) return completionPct >= 85 ? 'Summa Era · Sablay Ready' : 'Summa Energy';
  if (rounded <= 1.45) return completionPct >= 85 ? 'Sablay in Sight' : 'Uno Era';
  if (rounded <= 1.75) return completionPct >= 85 ? 'Road to Sablay' : 'Laude Trajectory';
  if (rounded <= 2.0) return 'Honor Roll Momentum';
  if (rounded <= 3.0) return 'Padayon, Iskolar!';
  return 'Bounce Back Term';
}

export function getMinRegularLoad(academicYear: string): number {
  return PANDEMIC_12_UNIT_YEARS.has(academicYear) ? 12 : 15;
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

export function formatGwa(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return round4(value).toFixed(4);
}

export function getAcademicStanding(gwa: number | null): AcademicStandingTier | null {
  if (gwa === null || !Number.isFinite(gwa)) return null;
  const rounded = round4(gwa);
  if (rounded <= 1.45) return 'University Scholar';
  if (rounded <= 1.75) return 'College Scholar';
  if (rounded <= 2.0) return 'Honor Roll';
  if (rounded <= 3.0) return 'Good Standing';
  return 'Needs Improvement';
}

export function getLatinHonorForCwag(cwag: number | null): LatinHonorTier | null {
  if (cwag === null || !Number.isFinite(cwag)) return null;
  const rounded = round4(cwag);
  if (rounded <= 1.2) return 'Summa Cum Laude';
  if (rounded <= 1.45) return 'Magna Cum Laude';
  if (rounded <= 1.75) return 'Cum Laude';
  return null;
}

export interface UpReference {
  title: string;
  url: string;
  note: string;
}

export const UP_REFERENCES: UpReference[] = [
  {
    title: 'UP Office of the University Registrar — Grading Policy',
    url: 'https://our.upd.edu.ph/files/acadinfo/GRADING%20SYSTEM.pdf',
    note: 'Official numerical scale (1.00 to 5.00), INC completion rules, and non-numeric marks.',
  },
  {
    title: 'UP Code Articles 381–383 — Honorifics & Graduation Honors',
    url: 'https://our.upd.edu.ph/files/acadinfo/UP%20CODE%20-%20Scholarship%20Rules.pdf',
    note: 'CWAG requirements for Summa, Magna, and Cum Laude plus semestral scholarship tiers.',
  },
  {
    title: 'UP Academic Information — Scholastic Standing Guidelines',
    url: 'https://our.upd.edu.ph/files/acadinfo/RULES%20ON%20SCHOLASTIC%20STANDING.pdf',
    note: 'Minimum academic performance standards, warning, probation, and delinquency policies.',
  },
  {
    title: 'UP System OVPAA — Pandemic Academic Load Policy',
    url: 'https://ovpaa.up.edu.ph/',
    note: 'Reduced 12-unit regular load rule in effect during AY 2020–2021 and AY 2021–2022.',
  },
  {
    title: 'UPLB Office of Student Affairs — Student Handbook',
    url: 'https://osa.uplb.edu.ph/',
    note: 'Unit weighting procedures, thesis S-grade resolution, and non-GWA course exclusions.',
  },
];
