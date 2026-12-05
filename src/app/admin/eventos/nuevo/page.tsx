import type { Metadata } from 'next';
import Link from 'next/link';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { FormularioEvento } from '../formulario-evento';

export const metadata: Metadata = { title: 'Crear evento' };

export default function PaginaCrearEvento() {
  return (
    <>
      <nav aria-label="Ruta" className="text-ink-muted text-sm">
        <Link href="/admin" className="underline-offset-4 hover:underline">
          Eventos
        </Link>{' '}
        / Crear evento
      </nav>
      <h1 className="text-headline font-extrabold">Crear evento</h1>
      <Tarjeta>
        <FormularioEvento />
      </Tarjeta>
    </>
  );
}
