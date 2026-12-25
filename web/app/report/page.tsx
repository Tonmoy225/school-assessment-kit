/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib';

export default function Report() {
  const [results, setResults] = useState<any[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const examId = new URLSearchParams(window.location.search).get('examId');
    api(examId ? `/exams/${examId}/results` : '/my-results').then(setResults).catch((e) => setError(e.message));
  }, []);

  if (!results) return <main>{error || 'Loading...'}</main>;
  if (!results.length) return <main>No published result yet.</main>;

  return (
    <main>
      <button className="print:hidden" onClick={() => window.print()}>Print</button>
      {results.map((r) => (
        <section key={r.id} className="card break-after-page overflow-x-auto">
          <h1>Report card: {r.exam.name}</h1>
          <p>{r.student.name}, {r.exam.class.name}, Roll {r.student.roll}</p>
          <table>
            <thead><tr><th>Subject</th><th>Full</th><th>Marks</th><th>Grade point</th></tr></thead>
            <tbody>
              {r.subjects.map((s: any) => (
                <tr key={s.name}><td>{s.name}</td><td>{s.fullMarks}</td><td>{s.absent ? 'Absent' : s.score}</td><td>{s.point}</td></tr>
              ))}
            </tbody>
          </table>
          <p>Total: {r.total} ({r.percentage}%)</p>
          <p>GPA: {r.gpa}</p>
          <p>Result: {r.passed ? 'Passed' : 'Failed'}</p>
          <p>Position: {r.position ?? 'None'}</p>
          <div className="sign"><span>Class teacher</span><span>Head teacher</span></div>
        </section>
      ))}
    </main>
  );
}
