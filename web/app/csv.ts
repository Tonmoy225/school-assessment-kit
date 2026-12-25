export type Imported = { studentId: number; score: number | null; absent: boolean };

// CSV format: roll,marks   (absent hole marks-er jaygay A)
export function parseMarksCsv(
  text: string,
  students: { studentId: number; roll: number }[],
  fullMarks: number,
) {
  const rows: Imported[] = [];
  const errors: string[] = [];
  const seen = new Set<number>();

  text.split(/\r?\n/).forEach((line, index) => {
    const [rollText = '', marks = ''] = line.split(',').map((v) => v.trim());
    if (!line.trim() || (index === 0 && rollText.toLowerCase().includes('roll'))) return;

    const fail = (reason: string) => errors.push(`Row ${index + 1}: ${reason}`);
    const student = students.find((s) => s.roll === Number(rollText));
    if (!student) return fail(`roll "${rollText}" is not in this class`);
    if (seen.has(student.studentId)) return fail(`roll ${rollText} appears twice`);
    seen.add(student.studentId);

    if (marks.toUpperCase() === 'A') {
      return rows.push({ studentId: student.studentId, score: null, absent: true });
    }
    const score = Number(marks);
    if (marks === '' || !Number.isInteger(score) || score < 0 || score > fullMarks) {
      return fail(`marks must be a whole number from 0 to ${fullMarks}, or A`);
    }
    rows.push({ studentId: student.studentId, score, absent: false });
  });

  return { rows, errors };
}
