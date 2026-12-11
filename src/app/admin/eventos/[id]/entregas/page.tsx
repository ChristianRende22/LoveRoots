import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import {
  formatearTamano,
  nombreArchivoEntrega,
  type VersionAnterior,
} from '@/modules/entregas/domain/entrega';
import { obtenerContenedor } from '@/server/contenedor';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { Alerta } from '@/shared/ui/alerta';
import { cn } from '@/shared/ui/cn';
import { Tarjeta } from '@/shared/ui/tarjeta';

export const metadata: Metadata = { title: 'Entregas del evento' };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ estado?: string }>;
};

const FILTROS = [
  { valor: 'todos', texto: 'Todos' },
  { valor: 'entregados', texto: 'Entregados' },
  { valor: 'pendientes', texto: 'Pendientes' },
] as const;

export default function PaginaEntregas(props: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando entregas…</p>}>
      <Entregas {...props} />
    </Suspense>
  );
}

async function Entregas({ params, searchParams }: Props) {
  const [{ id }, { estado }] = await Promise.all([params, searchParams]);
  const { eventos, entregas } = await obtenerContenedor();
  const evento = await eventos.obtener(id);
  if (!evento) notFound();
  const [filas, anteriores] = await Promise.all([
    entregas.listarAdmin(id),
    entregas.anterioresAdmin(id),
  ]);

  const entregados = filas.filter((f) => f.entrega).length;
  const sinLider = filas.filter((f) => !f.liderNombre);
  const filtro = FILTROS.find((f) => f.valor === estado)?.valor ?? 'todos';
  const visibles = filas.filter((f) =>
    filtro === 'entregados' ? f.entrega : filtro === 'pendientes' ? !f.entrega : true,
  );

  return (
    <Tarjeta className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-title font-bold">Entregas</h2>
        {evento.fechaLimitePdf ? (
          <p className="text-ink-muted text-sm">
            Fecha límite del PDF: {formatearFechaLimite(evento.fechaLimitePdf)}. Se entrega en la
            fase Registro.
          </p>
        ) : (
          <p className="text-ink-muted text-sm">
            Este evento no pide PDF. Para pedirlo, pon una fecha límite de entrega en Configuración.
          </p>
        )}
      </div>

      {filas.length === 0 ? (
        <p className="text-ink-muted">Aún no hay grupos. Importa los participantes primero.</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <p>
              <strong>{entregados}</strong> de {filas.length} grupos entregaron (
              {Math.round((entregados / filas.length) * 100)}%)
            </p>
            <progress
              value={entregados}
              max={filas.length}
              aria-label="Grupos que entregaron"
              className="accent-ink h-3 w-full"
            />
          </div>

          {sinLider.length > 0 && (
            <Alerta tono="aviso" titulo={`${sinLider.length} sin líder`}>
              Sin líder nadie puede subir el PDF:{' '}
              {sinLider.map((f) => `Grupo ${f.grupo}`).join(', ')}. Pueden elegirlo en su inicio, o
              asígnalo tú en Participantes.
            </Alerta>
          )}

          <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
            {FILTROS.map((f) => (
              <Link
                key={f.valor}
                href={f.valor === 'todos' ? `/admin/eventos/${id}/entregas` : `?estado=${f.valor}`}
                aria-current={filtro === f.valor ? 'true' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-bold',
                  filtro === f.valor ? 'bg-primary-container border-ink' : 'border-campo',
                )}
              >
                {f.texto}
              </Link>
            ))}
          </nav>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <caption className="sr-only">Entrega de PDF por grupo</caption>
              <thead className="border-campo border-b">
                <tr>
                  <th scope="col" className="p-3">
                    Grupo
                  </th>
                  <th scope="col" className="p-3">
                    Líder
                  </th>
                  <th scope="col" className="p-3">
                    Estado
                  </th>
                  <th scope="col" className="p-3">
                    Subido por
                  </th>
                  <th scope="col" className="p-3">
                    Archivo
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((f) => (
                  <tr key={f.grupo} className="border-outline border-b align-top">
                    <td className="p-3 font-bold whitespace-nowrap">Grupo {f.grupo}</td>
                    <td className="p-3">
                      {f.liderNombre ?? (
                        <span className="bg-error-container rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap">
                          Sin líder
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={cn(
                          'rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap',
                          f.entrega ? 'bg-success-container' : 'bg-warning-container',
                        )}
                      >
                        {f.entrega ? '✓ Entregado' : 'Pendiente'}
                      </span>
                    </td>
                    <td className="p-3">
                      {f.entrega ? (
                        <>
                          {f.entrega.subidoPor ?? '—'}
                          <br />
                          <span className="text-ink-muted">
                            {formatearFechaLimite(f.entrega.subidoEn)}
                          </span>
                          <Historial versiones={anteriores.filter((v) => v.grupo === f.grupo)} />
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="p-3">
                      {f.entrega ? (
                        <div className="flex flex-col gap-1">
                          <a
                            href={`/api/entregas/${f.entrega.id}`}
                            className="border-campo inline-flex min-h-11 items-center self-start rounded-lg border px-4 font-bold"
                            aria-label={`Descargar el PDF del grupo ${f.grupo}`}
                          >
                            Descargar
                          </a>
                          <span className="text-ink-muted text-xs">
                            {nombreArchivoEntrega(f.grupo, evento.nombre)} ·{' '}
                            {formatearTamano(f.entrega.tamanoBytes)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {visibles.length === 0 && <p className="text-ink-muted">No hay grupos con ese estado.</p>}
        </>
      )}
    </Tarjeta>
  );
}

/** NUEVO-09: quién subió cada versión reemplazada y cuándo. Esos archivos ya no se descargan. */
function Historial({ versiones }: { versiones: VersionAnterior[] }) {
  if (versiones.length === 0) return null;
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 font-bold">
        Historial ({versiones.length})
      </summary>
      <ul className="text-ink-muted flex flex-col gap-2">
        {versiones.map((v) => (
          <li key={v.id}>
            {v.nombreOriginal}
            <br />
            {v.subidoPor ?? '—'}, {formatearFechaLimite(v.subidoEn)}
          </li>
        ))}
      </ul>
    </details>
  );
}
