import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CRITERIOS } from '@/modules/evaluaciones/domain/criterios';
import { rankingDeGrupo, redondear1 } from '@/modules/resultados/domain/resultados';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { cargarResultados } from '../cargar-resultados';
import { MenuExportar } from '../menu-exportar';
import { SelectorGrupo, leerGrupo } from '../selector-grupo';

export const metadata: Metadata = { title: 'Ranking por grupo' };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default function PaginaRanking(props: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Calculando ranking…</p>}>
      <Ranking {...props} />
    </Suspense>
  );
}

async function Ranking({ params, searchParams }: Props) {
  const [{ id }, filtros] = await Promise.all([params, searchParams]);
  const { resumen, grupos } = await cargarResultados(id);
  // El ranking siempre es de UN grupo (se compara contra los compañeros que lo evaluaron).
  const grupo = leerGrupo(filtros.grupo, grupos) ?? grupos[0] ?? null;
  const filas = grupo === null ? [] : rankingDeGrupo(resumen, grupo);

  return (
    <Tarjeta className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-title font-bold">Ranking {grupo !== null && `del grupo ${grupo}`}</h2>
          <p className="text-ink-muted text-sm">
            Ordenado por promedio de pares. Empates comparten posición. Quien no tiene evaluaciones
            va al final.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {grupos.length > 0 && <SelectorGrupo grupos={grupos} actual={grupo} conTodos={false} />}
          <MenuExportar eventoId={id} />
        </div>
      </div>

      {filas.length === 0 ? (
        <p className="text-ink-muted">No hay participantes registrados en este grupo.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <caption className="sr-only">Ranking del grupo {grupo}</caption>
            <thead className="border-campo border-b">
              <tr>
                <th scope="col" className="p-3">
                  #
                </th>
                <th scope="col" className="p-3">
                  Nombre
                </th>
                <th scope="col" className="p-3">
                  Promedio
                </th>
                {CRITERIOS.map((c) => (
                  <th key={c.clave} scope="col" className="p-3">
                    {c.nombre}
                  </th>
                ))}
                <th scope="col" className="p-3">
                  Recibidas
                </th>
              </tr>
            </thead>
            <tbody>
              {filas.map(({ posicion, participante: p }) => (
                <tr key={p.id} className="border-outline border-b">
                  <td className="p-3 font-bold">{p.promedioPares === null ? '·' : posicion}</td>
                  <th scope="row" className="p-3 text-left font-normal">
                    <Link
                      href={`/admin/eventos/${id}/resultados/${p.id}`}
                      className="underline underline-offset-4"
                    >
                      {p.nombre}
                    </Link>
                  </th>
                  <td className="p-3 font-bold">{redondear1(p.promedioPares)}</td>
                  {CRITERIOS.map((c) => (
                    <td key={c.clave} className="p-3">
                      {redondear1(p.porCriterio[c.clave])}
                    </td>
                  ))}
                  <td className="p-3">
                    {p.recibidasPares} de {p.esperadasPares}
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
