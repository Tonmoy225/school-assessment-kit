'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const roles: Record<string, string> = { ADMIN: 'Admin', TEACHER: 'Teacher', STUDENT: 'Student' };
const menus: Record<string, string[][]> = {
  Admin: [['/admin', 'Dashboard'], ['/admin/manage', 'Manage records']],
  Teacher: [['/teacher', 'Marks entry']],
  Student: [['/report', 'My result']],
};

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
    <header className="topbar print:static">
      <div>
        <strong>Sunrise Model School</strong>
        {path !== '/' && (
          <>
            <nav className="print:hidden">
              {menus[role]?.map(([href, label]) => (
                <a key={href} href={href} className={path === href ? 'active' : ''}>{label}</a>
              ))}
            </nav>
            <p className="print:hidden">
              {role} / <button onClick={logout}>Sign out</button>
            </p>
          </>
        )}
      </div>
    </header>
  );
}
