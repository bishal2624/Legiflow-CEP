import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/legiflow/app-shell';

export const metadata: Metadata = {
  title: 'LegiFlow — AI Legal Document Analysis',
  description:
    'Demystifying legal documents with AI clause breakdown, risk analysis, key terms extraction, Q&A, and Indian legal references.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
