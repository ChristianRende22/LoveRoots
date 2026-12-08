import type { Metadata } from 'next';
import { Suspense } from 'react';
import { listarHistorial } from '@/modules/historial/infrastructure/consultas';
import { describirAccion } from '@/modules/historial/ui/describir-accion';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirDueno } from '@/server/guardias';
import { formatearFechaCorta } from '@/shared/lib/fechas';
import { DialogoConfirmacion } from '@/shared/ui/dialogo-confirmacion';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { FormularioAgregarAdmin, FormularioCambiarRol, FormularioQuitarAdmin } from './formularios';

export const metadata: Metadata = { title: 'Administradores' };

/** "Administradores" (diseño v2, solo dueño): lista, agregar, quitar, cambiar rol e historial. */
export default function PaginaAdministradores() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando…</p>}>
      <Administradores />
    </Suspense>
  );
}

async function Administradores() {
  const yo = await requerirDueno();
  const { admins, db } = await obtenerContenedor();
  const [lista, historial] = await Promise.all([
    admins.listar(),
    listarHistorial(db, { soloAdmins: true, limite: 20 }),
  ]);
  const unSoloDueno = lista.filter((a) => a.esDueno).length <= 1;

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-headline font-extrabold">
          Administradores{' '}
          <span className="bg-accent-container ml-2 rounded-full px-3 py-1 align-middle text-xs">
            Solo dueño
          </span>
        </h1>
        <p className="text-ink-muted">
          Gestiona las personas con acceso al panel de administración de LoveRoots.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Tarjeta className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Personas con acceso al panel</caption>
            <thead className="border-campo border-b">
              <tr>
                <th scope="col" className="p-3">
                  Nombre
                </th>
                <th scope="col" className="p-3">
                  Correo
                </th>
                <th scope="col" className="p-3">
                  Carnet
                </th>
                <th scope="col" className="p-3">
                  Rol
                </th>
                <th scope="col" className="p-3">
                  Agregado el
                </th>
                <th scope="col" className="p-3">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.map((a) => (
                <tr key={a.id} className="border-outline border-b">
                  <td className="p-3">
                    {a.nombre ?? <span className="text-ink-muted">Aún no entra</span>}
                  </td>
                  <td className="p-3">{a.correo}</td>
                  <td className="p-3 font-mono">{a.carnet}</td>
                  <td className="p-3">{a.esDueno ? 'Dueño' : 'Admin'}</td>
                  <td className="p-3">{formatearFechaCorta(a.agregadoEn)}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {a.esDueno ? (
                        <DialogoConfirmacion
                          textoDisparador="Volver admin"
                          titulo="Volver admin"
                          deshabilitado={unSoloDueno}
                          descripcion={
                            <>
                              <span>
                                {a.correo === yo.correo.toLowerCase()
                                  ? '¿Seguro que deseas dejar de ser dueño? Perderás acceso a esta pantalla.'
                                  : `¿Seguro que deseas volver admin a ${a.nombre ?? a.correo}?`}
                              </span>
                              <span>
                                Un admin no puede agregar admins ni eliminar participantes o
                                eventos.
                              </span>
                            </>
                          }
                        >
                          <FormularioCambiarRol id={a.id} hacerDueno={false} />
                        </DialogoConfirmacion>
                      ) : (
                        <>
                          <DialogoConfirmacion
                            textoDisparador="Hacer dueño"
                            titulo="Hacer dueño"
                            descripcion={
                              <>
                                <span>
                                  ¿Seguro que deseas hacer dueño a {a.nombre ?? a.correo}?
                                </span>
                                <span>
                                  Podrá agregar y quitar admins, cambiar roles y eliminar
                                  participantes y eventos.
                                </span>
                              </>
                            }
                          >
                            <FormularioCambiarRol id={a.id} hacerDueno />
                          </DialogoConfirmacion>
                          <DialogoConfirmacion
                            textoDisparador="Quitar"
                            titulo="Quitar acceso"
                            descripcion={`¿Seguro que deseas quitarle el acceso de administrador a ${a.nombre ?? a.correo}?`}
                          >
                            <FormularioQuitarAdmin id={a.id} />
                          </DialogoConfirmacion>
                        </>
                      )}
                    </div>
                    {a.esDueno && unSoloDueno && (
                      <p className="text-ink-muted mt-1 text-xs">
                        Es el único dueño. Haz dueño a otra persona primero.
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Tarjeta>

        <Tarjeta className="flex flex-col gap-4">
          <h2 className="text-title font-bold">Agregar administrador</h2>
          <FormularioAgregarAdmin />
        </Tarjeta>
      </div>

      <Tarjeta className="flex flex-col gap-3">
        <h2 className="text-title font-bold">Historial de acciones</h2>
        {historial.length === 0 ? (
          <p className="text-ink-muted">Todavía no hay cambios de administradores.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {historial.map((h) => (
              <li key={h.id} className="border-outline flex flex-col border-b pb-3 text-sm">
                <span className="text-ink-muted">
                  <time dateTime={h.fecha.toISOString()}>{formatearFechaCorta(h.fecha)}</time> ·{' '}
                  {h.actor}
                </span>
                <span>{describirAccion(h.accion, h.detalle)}</span>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}
