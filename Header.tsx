'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const roles: Record<string, string> = { ADMIN: 'Admin', TEACHER: 'Teacher', STUDENT: 'Student' };

export default function Header() {
  const path = usePathname();
  const [role, setRole] = useState('');

  // Token-er majher ongsho te role thake
  useEffect(() => {
    try {
      const token = localStorage.getItem('token') ?? '';
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      setRole(roles[JSON.parse(atob(payload)).role] ?? '');
    } catch {
      setRole('');
    }
  }, [path]);

  function logout() {
    localStorage.removeItem('token');
    window.location.href = '/';
  }

  return (
    <header className="topbar">
      <div>
        <p>
          <strong>Sunrise Model School</strong>
          <span>Examination and result portal</span>
        </p>
        {path !== '/' && (
          <p className="flex items-center gap-3 print:hidden">
            {role && <b>{role}</b>}
            <button onClick={logout}>Log out</button>
          </p>
        )}
      </div>
    </header>
  );
}
