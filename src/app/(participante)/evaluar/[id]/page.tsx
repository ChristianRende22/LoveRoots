import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { iniciales } from '@/modules/acceso/domain/usuario';
import { aceptaEvaluaciones } from '@/modules/eventos/domain/evento';
import {
  listarCompaneros,
  obtenerMiInscripcion,
} from '@/modules/participantes/infrastructure/consultas';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';
import { FormularioEvaluacion } from '../formulario-evaluacion';

export const metadata: Metadata = { title: 'Evaluar' };

type Props = { params: Promise<{ id: string }> };

export default function PaginaEvaluar({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando…</p>}>
      <Evaluar params={params} />
    </Suspense>
  );
}

async function Evaluar({ params }: Props) {
  const { id } = await params;
  const usuario = await requerirSesion();
  const { db } = await obtenerContenedor();
  const inscripcion = await obtenerMiInscripcion(db, usuario.id);
  if (!inscripcion?.avisoAceptado) redirect('/');
  if (!aceptaEvaluaciones(inscripcion, new Date())) redirect('/inicio');

  const companeros = await listarCompaneros(db, inscripcion.eventoId);
  const persona = companeros.find((c) => c.id === id);
  // Solo se evalúa a gente del propio grupo, y una sola vez (la base lo vuelve a exigir).
  if (!persona) redirect('/inicio');
  if (persona.yaEvaluado) redirect(`/evaluar/${id}/enviada`);

  const pendientes = companeros.filter((c) => !c.yaEvaluado);
  const posicion = pendientes.findIndex((c) => c.id === id);
  const anterior = pendientes[posicion - 1];
  const siguiente = pendientes[posicion + 1];
  const primerNombre = persona.nombre.split(' ')[0] ?? persona.nombre;

  return (
    <>
      <div className="flex items-center justify-between gap-3 text-sm">
        <Link href="/inicio" className="font-bold underline-offset-4 hover:underline">
          <span aria-hidden="true">← </span>Volver al inicio
        </Link>
        <span className="text-ink-muted">
          {posicion + 1} de {pendientes.length} pendientes
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="bg-primary-container flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-bold"
        >
          {iniciales(persona.nombre)}
        </span>
        <div>
          <h1 className="text-headline font-extrabold">
            {persona.soyYo ? 'Autoevaluación' : persona.nombre}
          </h1>
          <p className="text-ink-muted">Grupo {inscripcion.grupo} · Evaluación 360</p>
        </div>
      </div>
      <FormularioEvaluacion
        // key: al pasar a otra persona el formulario arranca de cero (y carga SU borrador).
        key={persona.id}
        eventoId={inscripcion.eventoId}
        evaluadoId={persona.id}
        primerNombre={persona.soyYo ? 'ti' : primerNombre}
        anterior={anterior && `/evaluar/${anterior.id}`}
        siguiente={siguiente && `/evaluar/${siguiente.id}`}
      />
    </>
  );
}
