/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib';
import { Imported, parseMarksCsv } from '../csv';
import Toast from '../Toast';

export default function Teacher() {
  const [subjects, setSubjects] = useState<any[] | null>(null);
  const [path, setPath] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [sheet, setSheet] = useState<any>(null);
  const [message, setMessage] = useState('');
  const close = useCallback(() => setMessage(''), []);

  useEffect(() => {
    api('/my-subjects').then(setSubjects).catch((e) => setMessage(e.message));
  }, []);

  async function open(value: string) {
    setPath(value);
    setErrors([]);
    setSheet(null);
    setMessage(value ? 'Loading...' : '');
    if (!value) return;
    try {
      setSheet(await api(value));
      setMessage('');
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  function change(i: number, patch: object) {
    setSheet({ ...sheet, rows: sheet.rows.map((r: any, x: number) => (x === i ? { ...r, ...patch } : r)) });
  }

  async function importCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const { rows, errors } = parseMarksCsv(await file.text(), sheet.rows, sheet.fullMarks);
    input.value = '';
    setErrors(errors);
    if (errors.length) return setMessage('CSV has errors. Nothing was imported.');
    setSheet({ ...sheet, rows: sheet.rows.map((r: any) => ({ ...r, ...rows.find((x: Imported) => x.studentId === r.studentId) })) });
    setMessage(`${rows.length} rows filled. Check, then save or submit.`);
  }

  async function save(submit: boolean) {
    const bad = sheet.rows.find((r: any) => !r.absent && r.score !== null &&
      (!Number.isInteger(r.score) || r.score < 0 || r.score > sheet.fullMarks));
    if (bad) return setMessage(`${bad.name}: marks must be between 0 and ${sheet.fullMarks}`);
    const marks = sheet.rows.map((r: any) => ({ studentId: r.studentId, score: r.absent ? null : r.score, absent: r.absent }));
    try {
      setMessage((await api(path, 'PUT', { marks, submit })).message);
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  return (
    <main>
      <h1>Marks entry</h1>
      {subjects?.length === 0 && <p>No subject is assigned to you.</p>}
      <select value={path} onChange={(e) => open(e.target.value)}>
        <option value="">{subjects ? 'Select subject and exam' : 'Loading...'}</option>
        {subjects?.map((s) => s.class.exams.map((x: any) => (
          <option key={`${x.id}-${s.id}`} value={`/exams/${x.id}/subjects/${s.id}/marks`}>
            {s.name}, {s.class.name}, {x.name}
          </option>
        )))}
      </select>
      {message === 'Loading...' ? <p>{message}</p> : <Toast message={message} onClose={close} />}
      {sheet && sheet.rows.length === 0 && <p>No students in this class.</p>}
      {sheet && sheet.rows.length > 0 && (
        <>
          {sheet.published && <p>Published. Marks are locked.</p>}
          <p className="mt-3">{sheet.rows.filter((r: any) => r.absent || r.score !== null).length} of {sheet.rows.length} students entered</p>
          <progress max={sheet.rows.length} value={sheet.rows.filter((r: any) => r.absent || r.score !== null).length} />
          {!sheet.published && (
            <div className="card mt-3">
              <label>Import CSV (roll,marks or A) <input type="file" accept=".csv" onChange={importCsv} /></label>
              {errors.length > 0 && (
                <ul className="mt-2 text-red-700">{errors.map((x) => <li key={x}>{x}</li>)}</ul>
              )}
            </div>
          )}
          <table>
            <thead><tr><th>Roll</th><th>Name</th><th>Marks / {sheet.fullMarks}</th><th>Absent</th></tr></thead>
            <tbody>
              {sheet.rows.map((r: any, i: number) => (
                <tr key={r.studentId}>
                  <td>{r.roll}</td>
                  <td>{r.name}</td>
                  <td>
                    <input type="number" min={0} max={sheet.fullMarks} className="w-20" disabled={r.absent || sheet.published}
                      value={r.score ?? ''} onChange={(e) => change(i, { score: e.target.value === '' ? null : Number(e.target.value) })} />
                  </td>
                  <td>
                    <input type="checkbox" checked={r.absent} disabled={sheet.published}
                      onChange={(e) => change(i, { absent: e.target.checked, score: null })} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button disabled={sheet.published} onClick={() => save(false)}>Save draft</button>
          <button disabled={sheet.published} onClick={() => save(true)}>Submit marks</button>
        </>
      )}
    </main>
  );
}
