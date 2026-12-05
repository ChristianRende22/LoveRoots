import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { obtenerContenedor } from '@/server/contenedor';
import { Importador } from './importador';

export default function PaginaImportar({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando…</p>}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { eventos } = await obtenerContenedor();
  const evento = await eventos.obtener(id);
  if (!evento) notFound();

  return (
    <>
      <nav aria-label="Ruta" className="text-ink-muted text-sm">
        <Link href="/admin" className="underline-offset-4 hover:underline">
          Eventos
        </Link>{' '}
        /{' '}
        <Link href={`/admin/eventos/${evento.id}`} className="underline-offset-4 hover:underline">
          {evento.nombre}
        </Link>{' '}
        / Importar
      </nav>
      <h1 className="text-headline font-extrabold">Importar participantes</h1>
      <Importador eventoId={evento.id} />
    </>
  );
}
