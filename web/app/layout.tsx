import type { Metadata } from 'next';
import Header from './Header';
import './globals.css';

export const metadata: Metadata = { title: 'Sunrise Model School results' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}
