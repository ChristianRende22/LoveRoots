import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { redondear1 } from '@/modules/resultados/domain/resultados';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { cargarResultados } from '../cargar-resultados';
import { MenuExportar } from '../menu-exportar';
import { SelectorGrupo, leerGrupo } from '../selector-grupo';

export const metadata: Metadata = { title: 'Resultados del evento' };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function PaginaResultados(props: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Calculando resultados…</p>}>
      <Resultados {...props} />
    </Suspense>
  );
}

async function Resultados({ params, searchParams }: Props) {
  const [{ id }, filtros] = await Promise.all([params, searchParams]);
  const { resumen, grupos, evaluaciones } = await cargarResultados(id);
  const grupo = leerGrupo(filtros.grupo, grupos);
  const filas = resumen
    .filter((r) => grupo === null || r.grupo === grupo)
    .sort((a, b) => a.grupo - b.grupo || a.nombre.localeCompare(b.nombre));

  return (
    <Tarjeta className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-title font-bold">Resultados por participante</h2>
          <p className="text-ink-muted text-sm">
            Promedio de pares: no incluye la autoevaluación. {evaluaciones.length} evaluaciones
            recibidas en total.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {grupos.length > 0 && <SelectorGrupo grupos={grupos} actual={grupo} />}
          <MenuExportar eventoId={id} />
        </div>
      </div>

      {filas.length === 0 ? (
        <p className="text-ink-muted">Aún no hay participantes en este evento.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <caption className="sr-only">Resultados por participante</caption>
            <thead className="border-campo border-b">
              <tr>
                <th scope="col" className="p-3">
                  Carnet
                </th>
                <th scope="col" className="p-3">
                  Nombre
                </th>
                <th scope="col" className="p-3">
                  Grupo
                </th>
                <th scope="col" className="p-3">
                  Enviadas
                </th>
                <th scope="col" className="p-3">
                  Recibidas
                </th>
                <th scope="col" className="p-3">
                  Promedio
                </th>
                <th scope="col" className="p-3">
                  Autoevaluación
                </th>
                <th scope="col" className="p-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.map((r) => (
                <tr key={r.id} className="border-outline border-b">
                  <td className="p-3 font-mono">{r.carnet}</td>
                  <td className="p-3">
                    {r.nombre}
                    {!r.vinculado && (
                      <span className="text-ink-muted ml-2 text-xs">(sin vincular)</span>
                    )}
                  </td>
                  <td className="p-3">Grupo {r.grupo}</td>
                  <td className="p-3">
                    {r.enviadas} de {r.esperadasEnviar}
                  </td>
                  <td className="p-3">
                    {r.recibidasPares} de {r.esperadasPares}
                  </td>
                  <td className="p-3 font-bold">{redondear1(r.promedioPares)}</td>
                  <td className="p-3">{redondear1(r.autoevaluacion)}</td>
                  <td className="p-3">
                    <Link
                      href={`/admin/eventos/${id}/resultados/${r.id}`}
                      className="font-bold underline underline-offset-4"
                    >
                      Ver persona<span className="sr-only">: {r.nombre}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Tarjeta>
  );
}
