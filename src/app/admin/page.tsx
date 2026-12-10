import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { eventoVencido, MESES_PARA_VENCER } from '@/modules/eventos/domain/evento';
import { obtenerContenedor } from '@/server/contenedor';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { Alerta } from '@/shared/ui/alerta';
import { InsigniaFase } from '@/shared/ui/insignia-fase';
import { Tarjeta } from '@/shared/ui/tarjeta';

export const metadata: Metadata = { title: 'Eventos' };

export default function PaginaEventos() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline font-extrabold">Eventos de evaluación 360</h1>
          <p className="text-ink-muted">
            Administra procesos de reclutamiento, fases y fechas límite.
          </p>
        </div>
        <Link
          href="/admin/eventos/nuevo"
          className="bg-accent inline-flex min-h-11 items-center rounded-lg px-5 text-sm font-bold"
        >
          Crear evento
        </Link>
      </div>
      <Suspense fallback={<p className="text-ink-muted">Cargando eventos…</p>}>
        <ListaEventos />
      </Suspense>
    </>
  );
}

async function ListaEventos() {
  const { eventos } = await obtenerContenedor();
  const lista = await eventos.listar();
  if (lista.length === 0)
    return <p className="text-ink-muted">Aún no hay eventos. Usa “Crear evento” para empezar.</p>;

  // NUEVO-04: la hora se lee después de esperar la sesión (Cache Components no permite antes).
  const ahora = new Date();
  const vencidos = lista.filter((e) => eventoVencido(e, ahora));

  return (
    <>
      {vencidos.length > 0 && (
        <Alerta
          tono="aviso"
          titulo={`${vencidos.length === 1 ? 'Un evento lleva' : `${vencidos.length} eventos llevan`} más de ${MESES_PARA_VENCER} meses cerrado${vencidos.length === 1 ? '' : 's'}`}
        >
          <p>Revisa si ya se pueden exportar y eliminar para no guardar datos de más.</p>
          <ul className="list-disc pl-5">
            {vencidos.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/admin/eventos/${e.id}`}
                  className="font-bold underline underline-offset-4"
                >
                  {e.nombre}
                </Link>
              </li>
            ))}
          </ul>
        </Alerta>
      )}
      <ul className="grid gap-4 lg:grid-cols-2">
        {lista.map((evento) => (
          <li key={evento.id}>
            <Tarjeta className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-title font-bold">{evento.nombre}</h2>
                <InsigniaFase fase={evento.fase} />
              </div>
              <p className="text-ink-muted text-sm">
                {evento.fechaLimite
                  ? `Cierre: ${formatearFechaLimite(evento.fechaLimite)}`
                  : 'Sin fecha límite'}
              </p>
              <Link
                href={`/admin/eventos/${evento.id}`}
                className="self-start rounded-lg py-2 text-sm font-bold underline-offset-4 hover:underline"
              >
                Abrir evento <span aria-hidden="true">→</span>
              </Link>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </>
  );
}
