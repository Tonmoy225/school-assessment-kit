/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib';
import Toast from '../Toast';

type Field = { name: string; label: string; type?: string; options?: any[] };

function AddForm({ title, path, fields, onDone }: { title: string; path: string; fields: Field[]; onDone: () => void }) {
  const [message, setMessage] = useState('');
  const close = useCallback(() => setMessage(''), []);
  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = new FormData(form);
    const body = Object.fromEntries(fields.map((f) => {
      const v = values.get(f.name) as string;
      return [f.name, f.options || f.type === 'number' ? Number(v) : v];
    }));
    try {
      await api(path, 'POST', body);
      form.reset();
      setMessage('Added');
      onDone();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }
  return (
    <form onSubmit={add}>
      <h2>{title}</h2>
      <div className="flex flex-wrap gap-2">
        {fields.map((f) => f.options ? (
          <select key={f.name} name={f.name} required>
            <option value="">{f.label}</option>
            {f.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        ) : (
          <input key={f.name} name={f.name} placeholder={f.label} type={f.type ?? 'text'} required />
        ))}
        <button>Add</button>
      </div>
      <Toast message={message} onClose={close} />
    </form>
  );
}

export default function Admin() {
  const [data, setData] = useState<any>(null);
  const [status, setStatus] = useState<any>(null);
  const [examId, setExamId] = useState('');
  const [list, setList] = useState<any>(null);
  const [message, setMessage] = useState('');

  const close = useCallback(() => setMessage(''), []);
  const load = useCallback(() => {
    Promise.all([api('/classes'), api('/teachers'), api('/exams')])
      .then(([classes, teachers, exams]) => setData({ classes, teachers, exams }))
      .catch((e) => setMessage(e.message));
  }, []);
  useEffect(load, [load]);

  async function openExam(id: string) {
    setExamId(id);
    setStatus(null);
    setList(null);
    setMessage('');
    if (!id) return;
    const classId = data.exams.find((x: any) => x.id === Number(id)).classId;
    try {
      const [s, students, subjects] = await Promise.all([
        api(`/exams/${id}/status`), api(`/students?classId=${classId}`), api(`/subjects?classId=${classId}`),
      ]);
      setStatus(s);
      setList({ students, subjects });
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  async function publish() {
    if (!confirm('Publish results? Marks will be locked.')) return;
    try {
      await api(`/exams/${examId}/publish`, 'POST');
      await openExam(examId);
      setMessage('Published');
    } catch (e) {
      setMessage((e as Error).message);
    }
  }

  if (!data) return <main>{message || 'Loading...'}</main>;
  const name = { name: 'name', label: 'Name' };
  const login = [{ name: 'email', label: 'Email', type: 'email' }, { name: 'password', label: 'Password', type: 'password' }];
  const classId = { name: 'classId', label: 'Class', options: data.classes };

  return (
    <main>
      <h1>Admin dashboard</h1>
      <section className="card">
      <h2>Publish results</h2>
      <select value={examId} onChange={(e) => openExam(e.target.value)}>
        <option value="">Select exam</option>
        {data.exams.map((x: any) => <option key={x.id} value={x.id}>{x.name}, {x.class.name}</option>)}
      </select>
      <Toast message={message} onClose={close} />
      {status && (status.published ? (
        <a className="underline" href={`/report?examId=${examId}`}>View report cards</a>
      ) : (
        <>
          {list && list.subjects.length > 0 && (
            <>
              <p className="mt-3">{list.subjects.length - status.missing.length} of {list.subjects.length} subjects submitted</p>
              <progress max={list.subjects.length} value={list.subjects.length - status.missing.length} />
            </>
          )}
          <p>{status.missing.length ? `Missing marks: ${status.missing.join(', ')}` : 'All marks submitted.'}</p>
          <button disabled={status.missing.length > 0} onClick={publish}>Publish</button>
        </>
      ))}
      {list && (
        <>
          <div className="overflow-x-auto">
            <table>
              <thead><tr><th>Roll</th><th>Student</th></tr></thead>
              <tbody>{list.students.map((s: any) => <tr key={s.id}><td>{s.roll}</td><td>{s.name}</td></tr>)}</tbody>
            </table>
            <table>
              <thead><tr><th>Subject</th><th>Full marks</th><th>Pass marks</th></tr></thead>
              <tbody>{list.subjects.map((s: any) => <tr key={s.id}><td>{s.name}</td><td>{s.fullMarks}</td><td>{s.passMarks}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
      </section>
      <AddForm title="Add class" path="/classes" fields={[name]} onDone={load} />
      <AddForm title="Add teacher" path="/teachers" fields={[name, ...login]} onDone={load} />
      <AddForm title="Add student" path="/students" onDone={() => openExam(examId)}
        fields={[name, { name: 'roll', label: 'Roll', type: 'number' }, classId, ...login]} />
      <AddForm title="Add subject" path="/subjects" onDone={() => openExam(examId)}
        fields={[name, { name: 'fullMarks', label: 'Full marks', type: 'number' }, { name: 'passMarks', label: 'Pass marks', type: 'number' },
          classId, { name: 'teacherId', label: 'Teacher', options: data.teachers }]} />
      <AddForm title="Add exam" path="/exams" fields={[name, classId]} onDone={load} />
    </main>
  );
}
