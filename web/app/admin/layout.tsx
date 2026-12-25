'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [['/admin', 'Dashboard'], ['/admin/manage', 'Manage records']];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <>
      <nav className="tabs print:hidden">
        <div>
          {tabs.map(([href, label]) => (
            <Link key={href} href={href} className={path === href ? 'active' : ''}>{label}</Link>
          ))}
        </div>
      </nav>
      {children}
    </>
  );
}
