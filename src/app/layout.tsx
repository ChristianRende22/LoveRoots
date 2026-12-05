import type { Metadata } from 'next';
import { Nunito } from 'next/font/google';
import './globals.css';

// Nunito: la fuente del design system. next/font la descarga en build y la sirve desde el mismo dominio.
const nunito = Nunito({ subsets: ['latin'], variable: '--font-nunito', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'LoveRoots · Evaluación 360', template: '%s · LoveRoots' },
  description: 'Evaluación entre compañeros del proceso de reclutamiento de LoveRoots.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={nunito.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
