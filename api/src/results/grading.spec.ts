import {
  assignPositions,
  calculateResult,
  findMissingSubjects,
  gradePoint,
  isValidScore,
} from './grading';

const sub = (score: number | null, absent = false) => ({
  name: 'Math',
  fullMarks: 100,
  passMarks: 33,
  score,
  absent,
});

describe('grading rules', () => {
  it('grade boundaries', () => {
    expect([80, 79, 60, 50, 40, 33, 32].map(gradePoint)).toEqual([5, 4, 3.5, 3, 2, 1, 0]);
  });

  it('rejects 105 out of 100 and negative marks', () => {
    expect(isValidScore(105, 100)).toBe(false);
    expect(isValidScore(-1, 100)).toBe(false);
    expect(isValidScore(100, 100)).toBe(true);
  });

  it('one failed subject fails the exam despite high marks', () => {
    const r = calculateResult([sub(95), sub(98), sub(20)]);
    expect(r.passed).toBe(false);
    expect(r.gpa).toBe(0);
    expect(assignPositions([r])[0].position).toBeNull();
  });

  it('absent means fail', () => {
    expect(calculateResult([sub(90), sub(null, true)]).passed).toBe(false);
  });

  it('equal totals share position and skip the next', () => {
    const list = [90, 80, 80, 70].map((total) => ({ total, passed: true }));
    expect(assignPositions(list).map((r) => r.position)).toEqual([1, 2, 2, 4]);
  });

  it('finds subjects with missing marks', () => {
    const submitted = [
      { studentId: 1, subjectId: 10 },
      { studentId: 2, subjectId: 10 },
      { studentId: 1, subjectId: 11 },
    ];
    expect(findMissingSubjects([1, 2], [10, 11], submitted)).toEqual([11]);
  });
});
