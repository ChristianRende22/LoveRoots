import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CRITERIOS } from '@/modules/evaluaciones/domain/criterios';
import { promedioEvaluacion, redondear1 } from '@/modules/resultados/domain/resultados';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { cargarResultados } from '../../cargar-resultados';

export const metadata: Metadata = { title: 'Resultados de la persona' };

type Props = { params: Promise<{ id: string; participanteId: string }> };

export default function PaginaPersona({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando resultados…</p>}>
      <Persona params={params} />
    </Suspense>
  );
}

async function Persona({ params }: Props) {
  const { id, participanteId } = await params;
  const { resumen, evaluaciones, participantes } = await cargarResultados(id);
  const persona = resumen.find((r) => r.id === participanteId);
  if (!persona) notFound();

  const nombrePorId = new Map(participantes.map((p) => [p.id, p.nombre]));
  // Recibidas de pares primero, ordenadas por fecha; la autoevaluación va aparte.
  const recibidas = evaluaciones
    .filter((e) => e.evaluadoId === persona.id && e.evaluadorId !== persona.id)
    .sort((a, b) => a.enviadoEn.getTime() - b.enviadoEn.getTime());
  const propia = evaluaciones.find(
    (e) => e.evaluadoId === persona.id && e.evaluadorId === persona.id,
  );

  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/admin/eventos/${id}/resultados`}
        className="text-sm font-bold underline underline-offset-4"
      >
        ← Volver a resultados
      </Link>

      <Tarjeta className="flex flex-col gap-4">
        <div>
          <h2 className="text-title font-bold">{persona.nombre}</h2>
          <p className="text-ink-muted text-sm">
            Carnet {persona.carnet} · Grupo {persona.grupo} · {persona.recibidasPares} de{' '}
            {persona.esperadasPares} evaluaciones de pares
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
          <div className="bg-surface rounded-lg p-4">
            <dt className="text-ink-muted text-xs font-bold">Promedio pares</dt>
            <dd className="text-headline font-extrabold">{redondear1(persona.promedioPares)}</dd>
          </div>
          {CRITERIOS.map((c) => (
            <div key={c.clave} className="bg-surface rounded-lg p-4">
              <dt className="text-ink-muted text-xs font-bold">{c.nombre}</dt>
              <dd className="text-title font-bold">{redondear1(persona.porCriterio[c.clave])}</dd>
            </div>
          ))}
          <div className="bg-surface rounded-lg p-4">
            <dt className="text-ink-muted text-xs font-bold">Autoevaluación</dt>
            <dd className="text-title font-bold">{redondear1(persona.autoevaluacion)}</dd>
          </div>
        </dl>
        <p className="text-ink-muted text-sm">
          La autoevaluación se muestra aparte y no entra en el promedio.
        </p>
      </Tarjeta>

      <Tarjeta className="flex flex-col gap-4">
        <h2 className="text-title font-bold">Comentarios recibidos ({recibidas.length})</h2>
        {recibidas.length === 0 ? (
          <p className="text-ink-muted">Todavía nadie de su grupo lo ha evaluado.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {recibidas.map((e) => (
              <li key={e.evaluadorId} className="border-outline flex flex-col gap-2 border-b pb-4">
                <p className="text-sm">
                  {/* Solo admins ven el autor (RNF de anonimato aplica a participantes). */}
                  <span className="font-bold">
                    {nombrePorId.get(e.evaluadorId) ?? 'Participante eliminado'}
                  </span>
                  <span className="text-ink-muted">
                    {' '}
                    · promedio {redondear1(promedioEvaluacion(e.notas))} ·{' '}
                    {formatearFechaLimite(e.enviadoEn)}
                  </span>
                </p>
                <p>
                  <span className="font-bold">Fortalezas: </span>
                  {e.fortalezas}
                </p>
                <p>
                  <span className="font-bold">Áreas de mejora: </span>
                  {e.mejoras}
                </p>
              </li>
            ))}
          </ul>
        )}
        {propia && (
          <div className="bg-surface flex flex-col gap-2 rounded-lg p-4">
            <h3 className="font-bold">Su autoevaluación</h3>
            <p>
              <span className="font-bold">Fortalezas: </span>
              {propia.fortalezas}
            </p>
            <p>
              <span className="font-bold">Áreas de mejora: </span>
              {propia.mejoras}
            </p>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}
