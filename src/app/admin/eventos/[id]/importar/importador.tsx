'use client';

import { useActionState, useState } from 'react';
import { MENSAJES_FILA } from '@/modules/participantes/ui/mensajes-importacion';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { Casilla } from '@/shared/ui/casilla';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { confirmarImportacion, revisarArchivo, type EstadoImportacion } from './acciones';

const INICIAL: EstadoImportacion = { paso: 'subir' };

/** Pantallas "Subir archivo" y "Vista previa y validación" de Stitch, en un solo flujo. */
export function Importador({ eventoId }: { eventoId: string }) {
  const [revision, revisar, revisando] = useActionState(revisarArchivo, INICIAL);
  const [importacion, importar, importando] = useActionState(confirmarImportacion, INICIAL);
  const [soloErrores, setSoloErrores] = useState(false);

  if (revision.paso === 'subir') {
    return (
      <Tarjeta className="flex flex-col gap-4">
        <form action={revisar} className="flex flex-col gap-4">
          <label htmlFor="archivo" className="text-title font-bold">
            Archivo .xlsx o .csv
          </label>
          <input
            id="archivo"
            name="archivo"
            type="file"
            accept=".csv,.xlsx"
            required
            aria-describedby="archivo-ayuda"
            className="border-campo bg-surface file:bg-accent file:text-ink rounded-lg border p-3 text-sm file:mr-4 file:min-h-11 file:rounded-lg file:border-0 file:px-4 file:font-bold"
          />
          <p id="archivo-ayuda" className="text-ink-muted text-sm">
            Tamaño máximo 4 MB · Hasta 500 participantes · Columnas: carnet (8 dígitos), nombre,
            grupo
          </p>
          <a
            href="/plantilla-participantes.csv"
            download
            className="self-start text-sm font-bold underline underline-offset-4"
          >
            Descargar plantilla (.csv)
          </a>
          {revision.error && <Alerta tono="error">{revision.error}</Alerta>}
          <Boton type="submit" variante="acento" disabled={revisando} className="self-start">
            {revisando ? 'Revisando…' : 'Revisar archivo'}
          </Boton>
        </form>
      </Tarjeta>
    );
  }

  const { resultado, filasCrudas } = revision;
  const filas = soloErrores ? resultado.filas.filter((f) => f.errores.length > 0) : resultado.filas;
  const error =
    importacion.paso === 'revisar' || importacion.paso === 'subir' ? importacion.error : undefined;

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-3 gap-3">
        <Resumen etiqueta="Filas" valor={resultado.filas.length} />
        <Resumen etiqueta="Válidas" valor={resultado.validas.length} />
        <Resumen etiqueta="Con errores" valor={resultado.totalConErrores} />
      </dl>

      {resultado.advertencias.map((a) => (
        <Alerta key={a.grupo} tono="aviso">
          El grupo {a.grupo} tiene {a.integrantes} personas y la mayoría tiene {a.tamanoTipico}.
          Revisa si es correcto.
        </Alerta>
      ))}

      <Casilla checked={soloErrores} onChange={(e) => setSoloErrores(e.target.checked)}>
        Mostrar solo errores ({resultado.totalConErrores})
      </Casilla>

      <div className="border-outline overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Vista previa de {revision.nombreArchivo}</caption>
          <thead className="bg-surface-container">
            <tr>
              <th scope="col" className="p-3">
                Fila
              </th>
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
                Estado
              </th>
            </tr>
          </thead>
          <tbody className="divide-outline divide-y">
            {filas.map((f) => (
              <tr
                key={f.numeroFila}
                className={f.errores.length > 0 ? 'bg-error-container' : undefined}
              >
                <td className="p-3 tabular-nums">{f.numeroFila}</td>
                <td className="p-3 tabular-nums">
                  {f.carnet || <span className="text-ink-muted">(vacío)</span>}
                </td>
                <td className="p-3">
                  {f.nombre || <span className="text-ink-muted">(vacío)</span>}
                </td>
                <td className="p-3">
                  {f.grupo || <span className="text-ink-muted">(vacío)</span>}
                </td>
                <td className="p-3 font-bold">
                  {f.errores.length > 0
                    ? f.errores.map((e) => MENSAJES_FILA[e]).join(' · ')
                    : 'Válida'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <Alerta tono="error">{error}</Alerta>}

      <form action={importar} className="flex flex-wrap gap-3">
        <input type="hidden" name="eventoId" value={eventoId} />
        <input type="hidden" name="filas" value={JSON.stringify(filasCrudas)} />
        <Boton
          type="submit"
          variante="acento"
          disabled={importando || resultado.validas.length === 0}
        >
          {importando ? 'Importando…' : `Importar ${resultado.validas.length} participantes`}
        </Boton>
        <Boton variante="secundario" onClick={() => window.location.reload()}>
          Corregir y volver a subir
        </Boton>
      </form>
    </div>
  );
}

function Resumen({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <div className="border-outline bg-surface-container rounded-lg border p-4">
      <dt className="text-ink-muted text-sm">{etiqueta}</dt>
      <dd className="text-headline font-extrabold tabular-nums">{valor}</dd>
    </div>
  );
}
