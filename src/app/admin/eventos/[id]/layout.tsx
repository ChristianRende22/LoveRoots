import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirAdmin } from '@/server/guardias';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { InsigniaFase } from '@/shared/ui/insignia-fase';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { CambioFase } from './cambio-fase';
import { PestanasEvento } from './pestanas-evento';
import { RecordarPendientes } from './recordar-pendientes';
import { StepperFases } from './stepper-fases';

type Props = { children: React.ReactNode; params: Promise<{ id: string }> };

/** Cabecera común del detalle de evento (diseño v2): ruta, nombre, stepper, acción de fase y pestañas. */
export default function LayoutEvento({ children, params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando evento…</p>}>
      <Cabecera params={params}>{children}</Cabecera>
    </Suspense>
  );
}

async function Cabecera({ children, params }: Props) {
  await requerirAdmin();
  const { id } = await params;
  const { eventos } = await obtenerContenedor();
  // RLS: si el admin participó en este evento, la base no se lo devuelve y aquí es 404.
  const evento = await eventos.obtener(id);
  if (!evento) notFound();

  return (
    <>
      <nav aria-label="Ruta" className="text-ink-muted text-sm">
        <Link href="/admin" className="underline-offset-4 hover:underline">
          Eventos
        </Link>{' '}
        / {evento.nombre}
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-headline font-extrabold">{evento.nombre}</h1>
        <InsigniaFase fase={evento.fase} />
      </div>
      {evento.descripcion && <p className="text-ink-muted max-w-3xl">{evento.descripcion}</p>}

      <Tarjeta className="flex flex-col gap-4">
        <StepperFases fase={evento.fase} />
        <p className="text-ink-muted text-sm">
          {evento.fechaLimite
            ? `Fecha límite de evaluación: ${formatearFechaLimite(evento.fechaLimite)}`
            : 'Sin fecha límite de evaluación todavía.'}
          {evento.fechaLimitePdf &&
            ` · Entrega del PDF: ${formatearFechaLimite(evento.fechaLimitePdf)}`}
        </p>
        <div className="flex flex-wrap items-start gap-3">
          <CambioFase eventoId={evento.id} fase={evento.fase} />
          {evento.fase === 'evaluacion' && <RecordarPendientes eventoId={evento.id} />}
        </div>
      </Tarjeta>

      <PestanasEvento eventoId={evento.id} />
      {children}
    </>
  );
}
