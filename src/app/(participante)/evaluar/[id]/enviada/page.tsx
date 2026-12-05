import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import {
  listarCompaneros,
  obtenerMiInscripcion,
} from '@/modules/participantes/infrastructure/consultas';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { LimpiarBorrador } from './limpiar-borrador';

export const metadata: Metadata = { title: 'Evaluación enviada' };

type Props = { params: Promise<{ id: string }> };

export default function PaginaEnviada({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando…</p>}>
      <Enviada params={params} />
    </Suspense>
  );
}

/** "¡Evaluación enviada!" (diseño). Solo se muestra si de verdad quedó registrada. */
async function Enviada({ params }: Props) {
  const { id } = await params;
  const usuario = await requerirSesion();
  const { db } = await obtenerContenedor();
  const inscripcion = await obtenerMiInscripcion(db, usuario.id);
  if (!inscripcion) redirect('/');
  const companeros = await listarCompaneros(db, inscripcion.eventoId);
  const persona = companeros.find((c) => c.id === id);
  if (!persona?.yaEvaluado) redirect('/inicio');
  const siguiente = companeros.find((c) => !c.yaEvaluado);

  return (
    <Tarjeta className="flex flex-col items-center gap-4 py-10 text-center">
      <LimpiarBorrador eventoId={inscripcion.eventoId} evaluadoId={id} />
      <span
        aria-hidden="true"
        className="bg-success-container flex size-16 items-center justify-center rounded-full text-3xl"
      >
        ✓
      </span>
      <h1 className="text-headline font-extrabold">¡Evaluación enviada!</h1>
      <p className="text-ink-muted">
        Tu evaluación para{' '}
        <strong className="text-ink">{persona.soyYo ? 'ti mismo' : persona.nombre}</strong> se
        registró correctamente.
      </p>
      <p className="text-ink-muted text-sm">{formatearFechaLimite(new Date())}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {siguiente && (
          <Link
            href={`/evaluar/${siguiente.id}`}
            className="bg-primary inline-flex min-h-11 items-center rounded-lg px-5 text-sm font-bold"
          >
            Evaluar a {siguiente.soyYo ? 'mí mismo' : siguiente.nombre}
          </Link>
        )}
        <Link
          href="/inicio"
          className="border-campo inline-flex min-h-11 items-center rounded-lg border px-5 text-sm font-bold"
        >
          Volver al inicio
        </Link>
      </div>
    </Tarjeta>
  );
}
