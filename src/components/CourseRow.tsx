import { GripVertical, Link2, Link2Off, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type {
  Course,
  CourseComputationMeta,
  CourseType,
  GradeValue,
} from '../engine/types';
import {
  COURSE_TYPES,
  NUMERICAL_GRADES,
  QUALITATIVE_GRADES,
  isDefaultNonGwaType,
} from '../engine/upRules';

export interface CourseRowProps {
  course: Course;
  meta: CourseComputationMeta;
  whatIfEnabled: boolean;
  isDense?: boolean;
  isLast: boolean;
  autoFocusCode?: boolean;
  semesterId?: string;
  rowIndex?: number;
  isDropTarget?: boolean;
  onDragStartCourse?: (e: React.DragEvent, courseId: string) => void;
  onDragOverRow?: (e: React.DragEvent, targetIndex: number) => void;
  onDropOnRow?: (e: React.DragEvent, targetIndex: number) => void;
  onDragEndRow?: () => void;
  onUpdate: (patch: Partial<Omit<Course, 'id'>>) => void;
  onDelete: () => void;
  onAddNextRow: () => void;
}

const QUICK_UNITS = [1, 2, 3, 4, 5, 6];

function getGradeColor(grade: GradeValue): string {
  if (grade === '5.00' || grade === 'F') return 'var(--danger-red)';
  if (grade === '4.00' || grade === 'INC') return 'var(--warning-amber)';
  return 'var(--text-primary)';
}

function CourseBadges({
  course,
  meta,
  whatIfEnabled,
  showWhatIfBadge = false,
  onUpdate,
}: {
  course: Course;
  meta: CourseComputationMeta;
  whatIfEnabled: boolean;
  showWhatIfBadge?: boolean;
  onUpdate: (patch: Partial<Omit<Course, 'id'>>) => void;
}) {
  const isNonGwa = isDefaultNonGwaType(course.type);
  const showNonGwa = !meta.isCountedInCwag && meta.exclusionReason === 'non-gwa-type' && isNonGwa;
  const showWhatIf = showWhatIfBadge && whatIfEnabled && meta.isWhatIfModified;

  if (!meta.carryOver && !meta.isConsumedThesisS && !showNonGwa && course.linkPriorThesisS !== false && !showWhatIf) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {showNonGwa && (
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            color: 'var(--text-muted)',
          }}
        >
          Excluded from GWA
        </span>
      )}
      {meta.isConsumedThesisS && (
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
          style={{
            backgroundColor: 'var(--honor-gold-bg)',
            color: 'var(--honor-gold)',
          }}
        >
          {course.units}u S carried to passing grade
        </span>
      )}
      {meta.carryOver && (
        <span
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
          style={{
            backgroundColor: 'var(--honor-gold-bg)',
            color: 'var(--honor-gold)',
          }}
          title={`Combined with ${meta.carryOver.sourceLabels.join(', ')}`}
        >
          <span>
            +{meta.carryOver.carriedUnits}u from S ({meta.carryOver.totalEffectiveUnits}u in CWAG)
          </span>
          <button
            type="button"
            onClick={() => onUpdate({ linkPriorThesisS: false })}
            className="cursor-pointer opacity-75 hover:opacity-100"
            title="Unlink prior S units"
            aria-label="Unlink prior S units"
          >
            <Link2Off className="h-3 w-3" />
          </button>
        </span>
      )}
      {course.type === 'SP/Thesis' && course.linkPriorThesisS === false && (
        <button
          type="button"
          onClick={() => onUpdate({ linkPriorThesisS: true })}
          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium underline"
          style={{ color: 'var(--text-muted)' }}
        >
          <Link2 className="h-3 w-3" />
          <span>Relink prior S</span>
        </button>
      )}
      {showWhatIf && (
        <span
          className="font-mono-num rounded px-1.5 py-0.5 text-[10px] font-bold"
          style={{
            backgroundColor: 'var(--warning-amber)',
            color: '#ffffff',
          }}
          title={`Original saved grade: ${course.grade}`}
        >
          was {course.grade}
        </span>
      )}
    </div>
  );
}

function CourseUnitsControl({
  units,
  onChangeUnits,
  onKeyDown,
  widthClass,
}: {
  units: number;
  onChangeUnits: (units: number) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  widthClass: string;
}) {
  const [showUnitChips, setShowUnitChips] = useState(false);

  return (
    <div className="relative">
      <input
        type="number"
        min={0}
        max={15}
        step={0.5}
        value={units}
        onFocus={() => setShowUnitChips(true)}
        onBlur={() => setTimeout(() => setShowUnitChips(false), 150)}
        onChange={(e) => {
          const val = Number(e.target.value);
          onChangeUnits(Number.isFinite(val) && val >= 0 ? val : 0);
        }}
        onKeyDown={onKeyDown}
        aria-label="Course units"
        className={`font-mono-num ${widthClass} rounded-md border px-1.5 py-1.5 text-center text-sm font-medium`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      />
      {showUnitChips && (
        <div
          className="absolute top-full left-0 z-20 mt-1 flex items-center gap-1 rounded-lg border p-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          {QUICK_UNITS.map((u) => (
            <button
              key={u}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChangeUnits(u);
                setShowUnitChips(false);
              }}
              className="font-mono-num h-6 w-6 cursor-pointer rounded text-xs font-semibold transition-colors"
              style={
                units === u
                  ? {
                      backgroundColor: 'var(--up-maroon-solid)',
                      color: '#ffffff',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface-muted)',
                      color: 'var(--text-primary)',
                    }
              }
            >
              {u}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function CourseTypeSelect({
  value,
  onChange,
  className,
}: {
  value: CourseType;
  onChange: (type: CourseType) => void;
  className: string;
}) {
  const typeMeta = COURSE_TYPES.find((t) => t.type === value);
  return (
    <div className="relative flex min-w-0 items-center">
      <span
        className="pointer-events-none absolute left-2.5 h-2 w-2 rounded-full"
        style={{ backgroundColor: typeMeta?.color ?? 'var(--up-maroon)' }}
        aria-hidden="true"
      />
      <select
        name="courseType"
        value={value}
        onChange={(e) => onChange(e.target.value as CourseType)}
        aria-label="Course type"
        className={`up-select w-full cursor-pointer rounded-md border py-1.5 pr-2 pl-6 text-sm ${className}`}
      >
        {COURSE_TYPES.map((ct) => (
          <option key={ct.type} value={ct.type}>
            {ct.type}
          </option>
        ))}
      </select>
    </div>
  );
}

function CourseGradeSelect({
  grade,
  isModified,
  onChange,
  onKeyDown,
  className,
}: {
  grade: GradeValue;
  isModified: boolean;
  onChange: (grade: GradeValue) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  className: string;
}) {
  return (
    <select
      name="courseGrade"
      value={grade}
      onChange={(e) => onChange(e.target.value as GradeValue)}
      onKeyDown={onKeyDown}
      aria-label="Course grade"
      className={`up-select font-mono-num w-full cursor-pointer rounded-md border px-2 py-1.5 text-sm font-semibold ${className}`}
      style={{
        borderColor: isModified ? 'var(--warning-amber)' : undefined,
        color: getGradeColor(grade),
      }}
    >
      <optgroup label="Numerical Grades">
        {NUMERICAL_GRADES.map((g) => (
          <option key={g.value} value={g.value}>
            {g.label} — {g.description}
          </option>
        ))}
      </optgroup>
      <optgroup label="Qualitative / Non-Numeric">
        {QUALITATIVE_GRADES.map((g) => (
          <option key={g.value} value={g.value}>
            {g.value === 'PLANNED' ? 'Planned — In Progress' : `${g.label} — ${g.description}`}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

export function CourseRow({
  course,
  meta,
  whatIfEnabled,
  isDense = false,
  isLast,
  autoFocusCode,
  rowIndex = 0,
  isDropTarget = false,
  onDragStartCourse,
  onDragOverRow,
  onDropOnRow,
  onDragEndRow,
  onUpdate,
  onDelete,
  onAddNextRow,
}: CourseRowProps) {
  const isNonGwa = isDefaultNonGwaType(course.type);
  const cellPy = isDense ? 'py-1' : 'py-2';
  const ctrlPy = isDense ? 'py-1 text-xs' : 'py-1.5 text-sm';

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && isLast) {
      e.preventDefault();
      onAddNextRow();
    }
  };

  return (
    <tr
      draggable={Boolean(onDragStartCourse)}
      onDragStart={(e) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'SELECT') {
          e.preventDefault();
          return;
        }
        onDragStartCourse?.(e, course.id);
      }}
      onDragOver={(e) => onDragOverRow?.(e, rowIndex)}
      onDrop={(e) => onDropOnRow?.(e, rowIndex)}
      onDragEnd={onDragEndRow}
      className="group border-b transition-colors"
      style={{
        borderColor: 'var(--border-subtle)',
        borderTop: isDropTarget ? '2px solid #F3AA2C' : undefined,
        backgroundColor: meta.isWhatIfModified
          ? 'var(--warning-amber-bg)'
          : 'transparent',
      }}
    >
      <td className={`${cellPy} pr-0 pl-2 align-middle w-6`}>
        <span
          className="inline-flex cursor-grab items-center justify-center opacity-35 transition-opacity group-hover:opacity-85 active:cursor-grabbing"
          style={{ color: 'var(--text-muted)' }}
          title="Drag course to reorder or move between semesters"
          aria-hidden="true"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </span>
      </td>

      <td className={`${cellPy} pr-2 pl-2 align-middle`}>
        <div className="flex flex-col gap-1">
          <input
            type="text"
            value={course.code}
            autoFocus={autoFocusCode}
            onChange={(e) => onUpdate({ code: e.target.value })}
            onKeyDown={handleKeyDown}
            placeholder="e.g. CMSC 123"
            aria-label="Course code"
            className={`w-full min-w-[96px] rounded-md border px-2 ${ctrlPy} font-medium transition-colors`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
          <CourseBadges
            course={course}
            meta={meta}
            whatIfEnabled={whatIfEnabled}
            onUpdate={onUpdate}
          />
        </div>
      </td>

      <td className={`px-2 ${cellPy} align-middle`}>
        <CourseTypeSelect
          value={course.type}
          onChange={(type) => onUpdate({ type })}
          className={`min-w-[132px] ${isDense ? 'py-1 text-xs' : ''}`}
        />
      </td>

      <td className={`px-2 ${cellPy} align-middle`}>
        <CourseUnitsControl
          units={course.units}
          onChangeUnits={(units) => onUpdate({ units })}
          onKeyDown={handleKeyDown}
          widthClass={`w-15 ${isDense ? 'py-1 text-xs' : ''}`}
        />
      </td>

      <td className={`px-2 ${cellPy} align-middle`}>
        <div className="flex flex-col gap-1">
          <CourseGradeSelect
            grade={meta.effectiveGrade}
            isModified={meta.isWhatIfModified}
            onChange={(grade) => onUpdate({ grade })}
            onKeyDown={handleKeyDown}
            className={`min-w-[168px] ${isDense ? 'py-1 text-xs' : ''}`}
          />
          {whatIfEnabled && meta.isWhatIfModified && (
            <span
              className="font-mono-num self-start rounded px-1.5 py-0.5 text-[10px] font-bold"
              style={{
                backgroundColor: 'var(--warning-amber)',
                color: '#ffffff',
              }}
              title={`Original saved grade: ${course.grade}`}
            >
              was {course.grade}
            </span>
          )}
        </div>
      </td>

      <td className={`px-2 ${cellPy} text-center align-middle`}>
        <input
          type="checkbox"
          checked={isNonGwa ? false : course.includeInCwag}
          disabled={isNonGwa}
          onChange={(e) => onUpdate({ includeInCwag: e.target.checked })}
          aria-label="Counts toward CWAG"
          title={
            isNonGwa
              ? `${course.type} is excluded from GWA & CWAG by UP rules`
              : 'Toggle whether this course counts toward your degree curriculum CWAG'
          }
          className="h-4 w-4 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
        />
      </td>

      <td className={`${cellPy} pr-3 pl-1 text-right align-middle`}>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Remove ${course.code || 'course'}`}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md opacity-60 transition-opacity hover:opacity-100"
          style={{ color: 'var(--danger-red)' }}
          title="Remove course"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
}

export function CourseMobileRow({
  course,
  meta,
  whatIfEnabled,
  isLast,
  autoFocusCode,
  onUpdate,
  onDelete,
  onAddNextRow,
}: CourseRowProps) {
  const isNonGwa = isDefaultNonGwaType(course.type);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && isLast) {
      e.preventDefault();
      onAddNextRow();
    }
  };

  return (
    <div
      className="space-y-2 px-3 py-3 transition-colors"
      style={{
        backgroundColor: meta.isWhatIfModified
          ? 'var(--warning-amber-bg)'
          : 'transparent',
      }}
    >
      {/* Row 1: Course Code + Type + Delete */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={course.code}
          autoFocus={autoFocusCode}
          onChange={(e) => onUpdate({ code: e.target.value })}
          onKeyDown={handleKeyDown}
          placeholder="Course code"
          aria-label="Course code"
          className="min-w-0 flex-1 rounded-md border px-2 py-1.5 text-sm font-medium"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
        <div className="min-w-0 flex-1">
          <CourseTypeSelect
            value={course.type}
            onChange={(type) => onUpdate({ type })}
            className="min-w-0"
          />
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Remove ${course.code || 'course'}`}
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-75 hover:opacity-100"
          style={{ color: 'var(--danger-red)' }}
          title="Remove course"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Row 2: Units + Grade + CWAG */}
      <div className="flex items-center gap-2">
        <div className="shrink-0">
          <CourseUnitsControl
            units={course.units}
            onChangeUnits={(units) => onUpdate({ units })}
            onKeyDown={handleKeyDown}
            widthClass="w-16"
          />
        </div>
        <div className="min-w-0 flex-1">
          <CourseGradeSelect
            grade={meta.effectiveGrade}
            isModified={meta.isWhatIfModified}
            onChange={(grade) => onUpdate({ grade })}
            onKeyDown={handleKeyDown}
            className="min-w-0"
          />
        </div>
        <label
          className="flex shrink-0 items-center gap-1.5 text-xs font-medium"
          style={{ color: isNonGwa ? 'var(--text-muted)' : 'var(--text-secondary)' }}
          title={
            isNonGwa
              ? `${course.type} is excluded from GWA & CWAG by UP rules`
              : 'Include in Cumulative CWAG'
          }
        >
          <input
            type="checkbox"
            checked={isNonGwa ? false : course.includeInCwag}
            disabled={isNonGwa}
            onChange={(e) => onUpdate({ includeInCwag: e.target.checked })}
            aria-label="Counts toward CWAG"
            className="h-4 w-4 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
          />
          <span>CWAG</span>
        </label>
      </div>

      {/* Row 3: Contextual badges */}
      <CourseBadges
        course={course}
        meta={meta}
        whatIfEnabled={whatIfEnabled}
        showWhatIfBadge
        onUpdate={onUpdate}
      />
    </div>
  );
}
