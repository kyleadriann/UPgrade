import { useCallback, useEffect, useMemo, useState } from 'react';
import { computeTranscriptSummary } from '../engine/calculator';
import { createSampleTranscriptState } from '../engine/sampleData';
import type {
  Course,
  CourseType,
  GradeValue,
  Semester,
  TermType,
  TranscriptState,
  TranscriptSummary,
} from '../engine/types';
import { ACADEMIC_YEARS, isDefaultNonGwaType } from '../engine/upRules';

const STORAGE_KEY = 'upgrade:transcript:v1';
const MAX_HISTORY = 40;

interface TranscriptHistory {
  past: TranscriptState[];
  present: TranscriptState;
  future: TranscriptState[];
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyState(): TranscriptState {
  return {
    version: 1,
    semesters: [],
    curriculumMode: 'remaining',
    remainingUnitsInput: 30,
    totalCurriculumUnits: 145,
    whatIfEnabled: false,
  };
}

function createBlankCourse(): Course {
  return {
    id: makeId('course'),
    code: '',
    type: 'Major/Core',
    units: 3,
    grade: '1.50',
    includeInCwag: true,
    linkPriorThesisS: true,
  };
}

function getNextTermAndYear(semesters: Semester[]): { academicYear: string; term: TermType } {
  if (semesters.length === 0) {
    return { academicYear: '2025-2026', term: '1st Sem' };
  }
  const last = semesters[semesters.length - 1];
  if (last.term === '1st Sem') {
    return { academicYear: last.academicYear, term: '2nd Sem' };
  }
  const idx = ACADEMIC_YEARS.indexOf(last.academicYear);
  const nextAy =
    idx >= 0 && idx + 1 < ACADEMIC_YEARS.length
      ? ACADEMIC_YEARS[idx + 1]
      : last.academicYear;
  return { academicYear: nextAy, term: '1st Sem' };
}

function loadInitialState(): TranscriptState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<TranscriptState>;
    if (!parsed || !Array.isArray(parsed.semesters)) {
      return createEmptyState();
    }
    return {
      version: 1,
      semesters: parsed.semesters,
      curriculumMode: parsed.curriculumMode === 'total' ? 'total' : 'remaining',
      remainingUnitsInput:
        typeof parsed.remainingUnitsInput === 'number' ? parsed.remainingUnitsInput : 30,
      totalCurriculumUnits:
        typeof parsed.totalCurriculumUnits === 'number' ? parsed.totalCurriculumUnits : 145,
      whatIfEnabled: Boolean(parsed.whatIfEnabled),
    };
  } catch {
    return createEmptyState();
  }
}

export function useTranscriptStore() {
  const [history, setHistory] = useState<TranscriptHistory>(() => ({
    past: [],
    present: loadInitialState(),
    future: [],
  }));
  const [whatIfOverrides, setWhatIfOverrides] = useState<Record<string, GradeValue>>({});

  const state = history.present;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, [state]);

  const commitState = useCallback((updater: (prev: TranscriptState) => TranscriptState) => {
    setHistory((h) => {
      const next = updater(h.present);
      if (next === h.present) return h;
      return {
        past: [...h.past.slice(-(MAX_HISTORY - 1)), h.present],
        present: next,
        future: [],
      };
    });
  }, []);

  const setSilentState = useCallback((updater: (prev: TranscriptState) => TranscriptState) => {
    setHistory((h) => ({ ...h, present: updater(h.present) }));
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const previous = h.past[h.past.length - 1];
      return {
        past: h.past.slice(0, -1),
        present: previous,
        future: [h.present, ...h.future.slice(0, MAX_HISTORY - 1)],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const next = h.future[0];
      return {
        past: [...h.past.slice(-(MAX_HISTORY - 1)), h.present],
        present: next,
        future: h.future.slice(1),
      };
    });
  }, []);

  const summary: TranscriptSummary = useMemo(
    () => computeTranscriptSummary(state, whatIfOverrides),
    [state, whatIfOverrides]
  );

  const toggleWhatIf = useCallback(() => {
    setSilentState((prev) => {
      const nextEnabled = !prev.whatIfEnabled;
      if (!nextEnabled) {
        setWhatIfOverrides({});
      }
      return { ...prev, whatIfEnabled: nextEnabled };
    });
  }, [setSilentState]);

  const resetWhatIf = useCallback(() => {
    setWhatIfOverrides({});
  }, []);

  const commitWhatIf = useCallback(() => {
    commitState((prev) => ({
      ...prev,
      semesters: prev.semesters.map((sem) => ({
        ...sem,
        courses: sem.courses.map((c) =>
          c.id in whatIfOverrides ? { ...c, grade: whatIfOverrides[c.id] } : c
        ),
      })),
    }));
    setWhatIfOverrides({});
  }, [commitState, whatIfOverrides]);

  const addSemester = useCallback(
    (initialCourses?: Course[], opts?: Partial<Semester>) => {
      const newSemId = makeId('sem');
      commitState((prev) => {
        const next = getNextTermAndYear(prev.semesters);
        const newSem: Semester = {
          id: newSemId,
          academicYear: opts?.academicYear ?? next.academicYear,
          term: opts?.term ?? next.term,
          isPlanned: opts?.isPlanned ?? false,
          isUnderloadExempt: opts?.isUnderloadExempt ?? false,
          courses:
            initialCourses && initialCourses.length > 0
              ? initialCourses
              : [createBlankCourse()],
        };
        return {
          ...prev,
          semesters: [...prev.semesters, newSem],
        };
      });
      return newSemId;
    },
    [commitState]
  );

  const updateSemester = useCallback(
    (semesterId: string, patch: Partial<Omit<Semester, 'id' | 'courses'>>) => {
      commitState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) =>
          sem.id === semesterId ? { ...sem, ...patch } : sem
        ),
      }));
    },
    [commitState]
  );

  const deleteSemester = useCallback(
    (semesterId: string) => {
      const target = state.semesters.find((s) => s.id === semesterId);
      if (target) {
        setWhatIfOverrides((old) => {
          const next = { ...old };
          for (const c of target.courses) delete next[c.id];
          return next;
        });
      }
      commitState((prev) => ({
        ...prev,
        semesters: prev.semesters.filter((s) => s.id !== semesterId),
      }));
    },
    [commitState, state.semesters]
  );

  const duplicateSemester = useCallback(
    (semesterId: string) => {
      commitState((prev) => {
        const target = prev.semesters.find((s) => s.id === semesterId);
        if (!target) return prev;
        const next = getNextTermAndYear(prev.semesters);
        const copy: Semester = {
          ...target,
          id: makeId('sem'),
          academicYear: next.academicYear,
          term: next.term,
          isPlanned: true,
          courses: target.courses.map((c) => ({ ...c, id: makeId('course') })),
        };
        return { ...prev, semesters: [...prev.semesters, copy] };
      });
    },
    [commitState]
  );

  const addCourse = useCallback(
    (semesterId: string, template?: Partial<Course>): string => {
      const newId = makeId('course');
      commitState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) => {
          if (sem.id !== semesterId) return sem;
          const type: CourseType = template?.type ?? 'Major/Core';
          const course: Course = {
            id: newId,
            code: template?.code ?? '',
            title: template?.title,
            type,
            units: template?.units ?? 3,
            grade: template?.grade ?? (sem.isPlanned ? 'PLANNED' : '1.50'),
            includeInCwag: isDefaultNonGwaType(type)
              ? false
              : template?.includeInCwag ?? true,
            linkPriorThesisS: template?.linkPriorThesisS ?? true,
          };
          return { ...sem, courses: [...sem.courses, course] };
        }),
      }));
      return newId;
    },
    [commitState]
  );

  const updateCourse = useCallback(
    (semesterId: string, courseId: string, patch: Partial<Omit<Course, 'id'>>) => {
      // When What-If Sandbox is active and only grade changed, record in ephemeral sandbox
      const keys = Object.keys(patch);
      if (state.whatIfEnabled && keys.length === 1 && keys[0] === 'grade' && patch.grade) {
        const nextGrade = patch.grade;
        setWhatIfOverrides((prev) => {
          const sem = state.semesters.find((s) => s.id === semesterId);
          const original = sem?.courses.find((c) => c.id === courseId);
          if (original && original.grade === nextGrade) {
            const copy = { ...prev };
            delete copy[courseId];
            return copy;
          }
          return { ...prev, [courseId]: nextGrade };
        });
        return;
      }

      commitState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) => {
          if (sem.id !== semesterId) return sem;
          return {
            ...sem,
            courses: sem.courses.map((c) => {
              if (c.id !== courseId) return c;
              const nextType = patch.type ?? c.type;
              let nextIncludeInCwag = patch.includeInCwag ?? c.includeInCwag;
              if (patch.type) {
                if (isDefaultNonGwaType(nextType)) {
                  nextIncludeInCwag = false;
                } else if (isDefaultNonGwaType(c.type)) {
                  // Switching from a non-GWA type to an academic type restores CWAG inclusion
                  nextIncludeInCwag = true;
                }
              }
              return {
                ...c,
                ...patch,
                includeInCwag: isDefaultNonGwaType(nextType) ? false : nextIncludeInCwag,
              };
            }),
          };
        }),
      }));
    },
    [commitState, state.whatIfEnabled, state.semesters]
  );

  const deleteCourse = useCallback(
    (semesterId: string, courseId: string) => {
      setWhatIfOverrides((prev) => {
        if (!(courseId in prev)) return prev;
        const copy = { ...prev };
        delete copy[courseId];
        return copy;
      });
      commitState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((sem) =>
          sem.id === semesterId
            ? { ...sem, courses: sem.courses.filter((c) => c.id !== courseId) }
            : sem
        ),
      }));
    },
    [commitState]
  );

  const moveCourse = useCallback(
    (
      sourceSemesterId: string,
      courseId: string,
      targetSemesterId: string,
      targetIndex?: number
    ) => {
      commitState((prev) => {
        const sourceSem = prev.semesters.find((s) => s.id === sourceSemesterId);
        const targetSem = prev.semesters.find((s) => s.id === targetSemesterId);
        if (!sourceSem || !targetSem) return prev;

        const sourceIdx = sourceSem.courses.findIndex((c) => c.id === courseId);
        if (sourceIdx < 0) return prev;
        const movingCourse = sourceSem.courses[sourceIdx];

        if (sourceSemesterId === targetSemesterId) {
          const updatedCourses = [...sourceSem.courses];
          updatedCourses.splice(sourceIdx, 1);
          let insertIdx = targetIndex ?? updatedCourses.length;
          if (targetIndex !== undefined && sourceIdx < targetIndex) {
            insertIdx = Math.max(0, targetIndex - 1);
          }
          insertIdx = Math.max(0, Math.min(updatedCourses.length, insertIdx));
          if (insertIdx === sourceIdx) return prev;
          updatedCourses.splice(insertIdx, 0, movingCourse);
          return {
            ...prev,
            semesters: prev.semesters.map((s) =>
              s.id === sourceSemesterId ? { ...s, courses: updatedCourses } : s
            ),
          };
        }

        const nextSourceCourses = sourceSem.courses.filter((c) => c.id !== courseId);
        const nextTargetCourses = [...targetSem.courses];
        const insertIdx = Math.max(
          0,
          Math.min(nextTargetCourses.length, targetIndex ?? nextTargetCourses.length)
        );
        nextTargetCourses.splice(insertIdx, 0, movingCourse);

        return {
          ...prev,
          semesters: prev.semesters.map((s) => {
            if (s.id === sourceSemesterId) return { ...s, courses: nextSourceCourses };
            if (s.id === targetSemesterId) return { ...s, courses: nextTargetCourses };
            return s;
          }),
        };
      });
    },
    [commitState]
  );

  const updatePlannerSettings = useCallback(
    (
      patch: Partial<
        Pick<TranscriptState, 'curriculumMode' | 'remainingUnitsInput' | 'totalCurriculumUnits'>
      >
    ) => {
      setSilentState((prev) => ({ ...prev, ...patch }));
    },
    [setSilentState]
  );

  const loadSampleData = useCallback(() => {
    setWhatIfOverrides({});
    commitState(() => createSampleTranscriptState());
  }, [commitState]);

  const clearAll = useCallback(() => {
    setWhatIfOverrides({});
    commitState(() => createEmptyState());
  }, [commitState]);

  const replaceTranscript = useCallback(
    (nextState: TranscriptState) => {
      setWhatIfOverrides({});
      commitState(() => nextState);
    },
    [commitState]
  );

  const importCoursesIntoSemester = useCallback(
    (
      targetSemesterId: string | 'NEW',
      coursesToAdd: Array<Pick<Course, 'code' | 'title' | 'type' | 'units' | 'grade'>>,
      newSemesterMeta?: { academicYear: string; term: TermType; isPlanned: boolean }
    ) => {
      const prepared: Course[] = coursesToAdd.map((c) => ({
        id: makeId('course'),
        code: c.code,
        title: c.title,
        type: c.type,
        units: c.units,
        grade: c.grade,
        includeInCwag: !isDefaultNonGwaType(c.type),
        linkPriorThesisS: true,
      }));

      commitState((prev) => {
        if (targetSemesterId === 'NEW') {
          const fallback = getNextTermAndYear(prev.semesters);
          const newSem: Semester = {
            id: makeId('sem'),
            academicYear: newSemesterMeta?.academicYear ?? fallback.academicYear,
            term: newSemesterMeta?.term ?? fallback.term,
            isPlanned: newSemesterMeta?.isPlanned ?? false,
            isUnderloadExempt: false,
            courses: prepared,
          };
          return { ...prev, semesters: [...prev.semesters, newSem] };
        }
        return {
          ...prev,
          semesters: prev.semesters.map((sem) =>
            sem.id === targetSemesterId
              ? { ...sem, courses: [...sem.courses, ...prepared] }
              : sem
          ),
        };
      });
    },
    [commitState]
  );

  const hasWhatIfEdits = Object.keys(whatIfOverrides).length > 0;

  return {
    state,
    summary,
    whatIfOverrides,
    hasWhatIfEdits,
    canUndo,
    canRedo,
    undo,
    redo,
    toggleWhatIf,
    resetWhatIf,
    commitWhatIf,
    addSemester,
    updateSemester,
    deleteSemester,
    duplicateSemester,
    addCourse,
    updateCourse,
    deleteCourse,
    moveCourse,
    updatePlannerSettings,
    loadSampleData,
    clearAll,
    replaceTranscript,
    importCoursesIntoSemester,
  };
}
