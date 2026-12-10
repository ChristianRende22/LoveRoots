'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/shared/ui/cn';

/**
 * Pestañas del evento como enlaces (no role="tab"): cada una es una URL distinta,
 * así funcionan atrás/adelante y se pueden compartir. aria-current marca la actual.
 */
export function PestanasEvento({ eventoId }: { eventoId: string }) {
  const ruta = usePathname();
  const base = `/admin/eventos/${eventoId}`;
  const pestanas = [
    {
      href: base,
      texto: 'Participantes',
      activa: ruta === base || ruta.startsWith(`${base}/importar`),
    },
    {
      href: `${base}/configuracion`,
      texto: 'Configuración',
      activa: ruta.startsWith(`${base}/configuracion`),
    },
    {
      href: `${base}/entregas`,
      texto: 'Entregas',
      activa: ruta.startsWith(`${base}/entregas`),
    },
    {
      href: `${base}/completitud`,
      texto: 'Completitud',
      activa: ruta.startsWith(`${base}/completitud`),
    },
    {
      href: `${base}/resultados`,
      texto: 'Resultados',
      activa: ruta.startsWith(`${base}/resultados`),
    },
    { href: `${base}/ranking`, texto: 'Ranking', activa: ruta.startsWith(`${base}/ranking`) },
  ];
  return (
    <nav aria-label="Secciones del evento" className="border-outline border-b">
      <ul className="flex gap-2 overflow-x-auto">
        {pestanas.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              aria-current={p.activa ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center border-b-4 px-4 text-sm font-bold',
                p.activa ? 'border-ink' : 'text-ink-muted border-transparent',
              )}
            >
              {p.texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
