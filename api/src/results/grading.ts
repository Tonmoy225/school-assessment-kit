export type SubjectMark = {
  name: string;
  fullMarks: number;
  passMarks: number;
  score: number | null;
  absent: boolean;
};

export function gradePoint(percent: number): number {
  if (percent >= 80) return 5;
  if (percent >= 70) return 4;
  if (percent >= 60) return 3.5;
  if (percent >= 50) return 3;
  if (percent >= 40) return 2;
  if (percent >= 33) return 1;
  return 0;
}

export function isValidScore(score: number, fullMarks: number): boolean {
  return Number.isInteger(score) && score >= 0 && score <= fullMarks;
}

export function calculateResult(marks: SubjectMark[]) {
  const subjects = marks.map((m) => {
    const score = m.absent ? 0 : (m.score ?? 0);
    const point = m.absent ? 0 : gradePoint((score * 100) / m.fullMarks);
    const passed = !m.absent && score >= m.passMarks && point > 0;
    return { ...m, score, point, passed };
  });

  const total = subjects.reduce((sum, s) => sum + s.score, 0);
  const full = subjects.reduce((sum, s) => sum + s.fullMarks, 0);
  const passed = subjects.length > 0 && subjects.every((s) => s.passed);
  const average = subjects.reduce((sum, s) => sum + s.point, 0) / subjects.length;

  return {
    subjects,
    total,
    percentage: full ? Number(((total * 100) / full).toFixed(2)) : 0,
    passed,
    gpa: passed ? Number(average.toFixed(2)) : 0,
  };
}

// Fail korle position null. Same total = same position (1, 2, 2, 4)
export function assignPositions<T extends { total: number; passed: boolean }>(results: T[]) {
  return results.map((r) => ({
    ...r,
    position: r.passed
      ? 1 + results.filter((o) => o.passed && o.total > r.total).length
      : null,
  }));
}

// Kon subject-e kono student-er mark ekhono submit hoy nai
export function findMissingSubjects(
  studentIds: number[],
  subjectIds: number[],
  submitted: { studentId: number; subjectId: number }[],
): number[] {
  const done = new Set(submitted.map((m) => `${m.studentId}-${m.subjectId}`));
  return subjectIds.filter((sub) => studentIds.some((st) => !done.has(`${st}-${sub}`)));
}
