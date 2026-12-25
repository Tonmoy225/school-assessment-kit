'use client';
import { usePathname } from 'next/navigation';

export default function Header() {
  const path = usePathname();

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
        {path !== '/' && <button className="print:hidden" onClick={logout}>Log out</button>}
      </div>
    </header>
  );
}
