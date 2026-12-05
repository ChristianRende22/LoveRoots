import type { Metadata } from 'next';
import { Suspense } from 'react';
import { completitudPorGrupo } from '@/modules/resultados/domain/resultados';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { cargarResultados } from '../cargar-resultados';

export const metadata: Metadata = { title: 'Completitud del evento' };

type Props = { params: Promise<{ id: string }> };

export default function PaginaCompletitud({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Calculando completitud…</p>}>
      <Completitud params={params} />
    </Suspense>
  );
}

async function Completitud({ params }: Props) {
  const { id } = await params;
  const { resumen } = await cargarResultados(id);
  const filas = completitudPorGrupo(resumen);
  const pendientesPorPersona = resumen
    .filter((r) => r.vinculado && r.enviadas < r.esperadasEnviar)
    .sort((a, b) => a.grupo - b.grupo || a.nombre.localeCompare(b.nombre));
  const sinVincular = resumen.filter((r) => !r.vinculado).length;

  return (
    <div className="flex flex-col gap-6">
      <Tarjeta className="flex flex-col gap-4">
        <h2 className="text-title font-bold">Completitud por grupo</h2>
        <p className="text-ink-muted text-sm">
          Esperadas = registrados × registrados del grupo (cada uno evalúa a todos, incluido a sí
          mismo). Solo cuentan quienes vincularon su cuenta.
          {sinVincular > 0 && ` Hay ${sinVincular} sin vincular que no cuentan.`}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <caption className="sr-only">Evaluaciones enviadas por grupo</caption>
            <thead className="border-campo border-b">
              <tr>
                <th scope="col" className="p-3">
                  Grupo
                </th>
                <th scope="col" className="p-3">
                  Registrados
                </th>
                <th scope="col" className="p-3">
                  Enviadas
                </th>
                <th scope="col" className="p-3">
                  Pendientes
                </th>
                <th scope="col" className="p-3">
                  Avance
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => {
                const total = f.grupo === 'total';
                const pct = f.porcentaje === null ? null : Math.round(f.porcentaje);
                return (
                  <tr
                    key={String(f.grupo)}
                    className={total ? 'font-bold' : 'border-outline border-b'}
                  >
                    <th scope="row" className="p-3 text-left">
                      {total ? 'Total' : `Grupo ${f.grupo}`}
                    </th>
                    <td className="p-3">{f.participantes}</td>
                    <td className="p-3">
                      {f.enviadas} de {f.esperadas}
                    </td>
                    <td className="p-3">{f.pendientes}</td>
                    <td className="p-3">
                      {pct === null ? (
                        <span className="text-ink-muted">Sin registrados</span>
                      ) : (
                        <div className="flex items-center gap-2">
                          {/* La barra es decorativa: el número va en texto al lado. */}
                          <div aria-hidden="true" className="bg-outline h-2 w-24 rounded-full">
                            <div className="bg-ink h-2 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span>{pct}%</span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Tarjeta>

      <Tarjeta className="flex flex-col gap-4">
        <h2 className="text-title font-bold">
          Quién tiene pendientes ({pendientesPorPersona.length})
        </h2>
        {pendientesPorPersona.length === 0 ? (
          <p className="text-ink-muted">Nadie tiene evaluaciones pendientes.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {pendientesPorPersona.map((p) => (
              <li
                key={p.id}
                className="border-outline flex flex-wrap justify-between gap-2 border-b pb-2"
              >
                <span>
                  {p.nombre} <span className="text-ink-muted">· Grupo {p.grupo}</span>
                </span>
                <span className="text-ink-muted">
                  {p.enviadas} de {p.esperadasEnviar} enviadas
                </span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
