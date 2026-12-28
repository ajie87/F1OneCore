import type { Metadata } from 'next';
import './globals.css';
import { BackofficeSessionProvider } from '@/components/BackofficeSessionProvider';

export const metadata: Metadata = {
  title: 'FinCore Multifinance — Backoffice (G1)',
  description: 'Gate G1 backoffice shell: identitas, otorisasi, maker-checker, audit, health, operasional.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">
        <BackofficeSessionProvider>{children}</BackofficeSessionProvider>
      </body>
    </html>
  );
}
