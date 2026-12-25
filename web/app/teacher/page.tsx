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
  const [saved, setSaved] = useState<any[]>([]);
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
      const data = await api(value);
      setSheet(data);
      setSaved(data.rows);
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
      const res = await api(path, 'PUT', { marks, submit });
      setSaved(sheet.rows);
      setMessage(res.message);
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  // Row ta server-e save ache kina
  function status(r: any) {
    if (!r.absent && r.score === null) return 'Missing';
    const old = saved.find((x) => x.studentId === r.studentId);
    return old && old.score === r.score && old.absent === r.absent ? 'Saved' : 'Unsaved';
  }

  // Enter chaple porer student-er ghor
  function next(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    const inputs = [...document.querySelectorAll<HTMLInputElement>('input[type=number]:not(:disabled)')];
    inputs[inputs.indexOf(e.currentTarget) + 1]?.focus();
  }

  let title = 'Marks entry';
  let info = 'Select a subject and exam';
  for (const s of subjects ?? []) {
    for (const x of s.class.exams) {
      if (path !== `/exams/${x.id}/subjects/${s.id}/marks`) continue;
      title = `${s.name} · ${s.class.name}`;
      info = `${x.name} / Full marks ${s.fullMarks} / Pass marks ${s.passMarks}`;
    }
  }
  const done = sheet ? sheet.rows.filter((r: any) => status(r) === 'Saved').length : 0;

  return (
    <main>
      <div className="pagehead">
        <div>
          <h1>{title}</h1>
          <p className="muted">{info}</p>
        </div>
        {sheet && sheet.rows.length > 0 && (
          <div>
            <button className="light" disabled={sheet.published} onClick={() => save(false)}>Save draft</button>
            <button className="primary" disabled={sheet.published} onClick={() => save(true)}>Submit</button>
          </div>
        )}
      </div>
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
          <div className="progress">
            <b>{done} of {sheet.rows.length} entries saved</b>
            <progress max={sheet.rows.length} value={done} />
          </div>
          {!sheet.published && (
            <div className="card mt-3">
              <label>Import CSV (roll,marks or A) <input type="file" accept=".csv" onChange={importCsv} /></label>
              {errors.length > 0 && (
                <ul className="mt-2 text-red-700">{errors.map((x) => <li key={x}>{x}</li>)}</ul>
              )}
            </div>
          )}
          <div className="overflow-x-auto">
          <table>
            <thead><tr><th>Roll</th><th>Name</th><th>Marks / {sheet.fullMarks}</th><th>Absent</th><th>Status</th></tr></thead>
            <tbody>
              {sheet.rows.map((r: any, i: number) => (
                <tr key={r.studentId}>
                  <td>{r.roll}</td>
                  <td>{r.name}</td>
                  <td>
                    <input type="number" min={0} max={sheet.fullMarks} className="w-20" disabled={r.absent || sheet.published}
                      value={r.score ?? ''} placeholder={r.absent ? '—' : 'Enter'} onKeyDown={next} onChange={(e) => change(i, { score: e.target.value === '' ? null : Number(e.target.value) })} />
                  </td>
                  <td>
                    <input type="checkbox" checked={r.absent} disabled={sheet.published}
                      onChange={(e) => change(i, { absent: e.target.checked, score: null })} />
                  </td>
                  <td className={status(r)}>{status(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </>
      )}
    </main>
  );
}
