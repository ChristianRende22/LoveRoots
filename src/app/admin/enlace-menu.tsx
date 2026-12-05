'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/ui/cn';

/** Enlace de la barra lateral: resalta la sección actual y la marca con aria-current. */
export function EnlaceMenu({ href, children }: { href: string; children: React.ReactNode }) {
  const ruta = usePathname();
  const activo =
    href === '/admin'
      ? ruta === '/admin' || ruta.startsWith('/admin/eventos')
      : ruta.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={activo ? 'page' : undefined}
      className={cn(
        'flex min-h-11 items-center rounded-lg px-4 text-sm font-bold',
        activo ? 'bg-accent-container' : 'hover:bg-surface-container',
      )}
    >
      {children}
    </Link>
  );
}
