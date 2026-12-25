/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib';
import Toast from '../../Toast';

type Column = { key: string; label: string; number?: boolean; options?: any[] };

function Row({ item, path, columns, onDone, onError }: {
  item: any; path: string; columns: Column[]; onDone: () => void; onError: (m: string) => void;
}) {
  const [values, setValues] = useState<any>(item);

  async function send(method: 'PATCH' | 'DELETE') {
    if (method === 'DELETE' && !confirm(`Delete ${item.name}?`)) return;
    const body = Object.fromEntries(columns.map((c) => [c.key, c.number || c.options ? Number(values[c.key]) : values[c.key]]));
    try {
      await api(`${path}/${item.id}`, method, method === 'PATCH' ? body : undefined);
      onError(method === 'PATCH' ? 'Saved' : 'Deleted');
      onDone();
    } catch (e) {
      onError((e as Error).message);
    }
  }

  return (
    <tr>
      {columns.map((c) => {
        const set = (e: { target: { value: string } }) => setValues({ ...values, [c.key]: e.target.value });
        return (
          <td key={c.key}>
            {c.options ? (
              <select aria-label={c.label} value={values[c.key]} onChange={set}>
                {c.options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            ) : (
              <input aria-label={c.label} type={c.number ? 'number' : 'text'} className={c.number ? 'w-20' : 'w-40'} value={values[c.key]} onChange={set} />
            )}
          </td>
        );
      })}
      <td className="whitespace-nowrap">
        <button onClick={() => send('PATCH')}>Save</button>
        <button onClick={() => send('DELETE')}>Delete</button>
      </td>
    </tr>
  );
}

export default function Manage() {
  const [data, setData] = useState<any>(null);
  const [classId, setClassId] = useState('');
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);
  const close = useCallback(() => setMessage(''), []);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    async function load() {
      const [classes, teachers] = await Promise.all([api('/classes'), api('/teachers')]);
      const id = classes.some((c: any) => String(c.id) === classId) ? classId : '';
      const [students, subjects] = id
        ? await Promise.all([api(`/students?classId=${id}`), api(`/subjects?classId=${id}`)])
        : [[], []];
      setData({ classes, teachers, students, subjects, id });
    }
    load().catch((e) => setMessage(e.message));
  }, [classId, version]);

  if (!data) return <main>{message || 'Loading...'}</main>;
  const common = { onDone: reload, onError: setMessage };
  const name = { key: 'name', label: 'Name' };

  const table = (title: string, path: string, columns: Column[], items: any[]) => (
    <section className="card overflow-x-auto">
      <h2>{title}</h2>
      {items.length === 0 ? <p>Nothing here yet.</p> : (
        <table>
          <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Action</th></tr></thead>
          <tbody>
            {items.map((item) => <Row key={`${item.id}-${version}`} item={item} path={path} columns={columns} {...common} />)}
          </tbody>
        </table>
      )}
    </section>
  );

  return (
    <main>
      <h1>Manage records</h1>
      <Toast message={message} onClose={close} />
      {table('Classes', '/classes', [name], data.classes)}
      <select aria-label="Class" className="mb-4" value={data.id} onChange={(e) => { setClassId(e.target.value); setMessage(''); }}>
        <option value="">Select a class to see students and subjects</option>
        {data.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {data.id && (
        <>
          {table('Students', '/students', [{ key: 'roll', label: 'Roll', number: true }, name], data.students)}
          {table('Subjects', '/subjects', [name, { key: 'fullMarks', label: 'Full marks', number: true },
            { key: 'passMarks', label: 'Pass marks', number: true }, { key: 'teacherId', label: 'Teacher', options: data.teachers }], data.subjects)}
        </>
      )}
    </main>
  );
}
