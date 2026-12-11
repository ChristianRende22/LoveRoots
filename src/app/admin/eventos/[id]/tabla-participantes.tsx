'use client';

import { useMemo, useState } from 'react';
import {
  filtrarParticipantes,
  type ParticipanteAdmin,
} from '@/modules/participantes/domain/gestion-participantes';
import { CampoTexto } from '@/shared/ui/campo-texto';
import { DialogoConfirmacion } from '@/shared/ui/dialogo-confirmacion';
import { AccionConfirmada } from './accion-confirmada';
import { eliminarParticipante, marcarLider } from './acciones-participantes';
import { FormularioParticipante } from './formulario-participante';

/**
 * Tabla "Participantes" (diseño v2). Búsqueda y filtro en el cliente: son ~150 filas,
 * no vale la pena ir al servidor en cada tecla. La regla del filtro es una función pura
 * del dominio (filtrarParticipantes), probada aparte.
 */
export function TablaParticipantes({
  eventoId,
  lista,
  editable,
  esDueno,
}: {
  eventoId: string;
  lista: ParticipanteAdmin[];
  /** false con el evento Cerrado. */
  editable: boolean;
  esDueno: boolean;
}) {
  const [texto, setTexto] = useState('');
  const [grupo, setGrupo] = useState<number | null>(null);
  const grupos = useMemo(
    () => [...new Set(lista.map((p) => p.grupo))].sort((a, b) => a - b),
    [lista],
  );
  const visibles = filtrarParticipantes(lista, texto, grupo);
  const liderDe = (g: number) => lista.find((p) => p.grupo === g && p.esLider);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-60 flex-1">
          <CampoTexto
            etiqueta="Buscar por nombre o carnet"
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filtro-grupo" className="text-sm font-bold">
            Grupo
          </label>
          <select
            id="filtro-grupo"
            className="border-campo bg-surface min-h-11 rounded-lg border px-4"
            value={grupo ?? ''}
            onChange={(e) => setGrupo(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">Todos los grupos ({grupos.length})</option>
            {grupos.map((g) => (
              <option key={g} value={g}>
                Grupo {g}
              </option>
            ))}
          </select>
        </div>
        {editable && (
          <DialogoConfirmacion
            textoDisparador="Agregar participante"
            varianteDisparador="acento"
            titulo="Agregar participante"
            descripcion="Para alguien que faltó en el Excel. Si el grupo no existe, se crea."
          >
            <FormularioParticipante eventoId={eventoId} />
          </DialogoConfirmacion>
        )}
      </div>

      {/* role="status": el lector de pantalla anuncia el conteo al filtrar. */}
      <p role="status" className="text-ink-muted text-sm">
        Mostrando {visibles.length} de {lista.length}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <caption className="sr-only">Participantes del evento</caption>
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
                Vinculado (Google)
              </th>
              <th scope="col" className="p-3">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((p) => {
              const liderActual = liderDe(p.grupo);
              return (
                <tr key={p.id} className="border-outline border-b align-top">
                  <td className="p-3 font-mono">{p.carnet}</td>
                  <td className="p-3">
                    {p.nombre}
                    {p.esLider && (
                      <span className="bg-accent-container ml-2 rounded-full px-2 py-0.5 text-xs font-bold">
                        Líder
                      </span>
                    )}
                  </td>
                  <td className="p-3 whitespace-nowrap">Grupo {p.grupo}</td>
                  <td className="p-3">{p.vinculado ? 'Sí' : 'No'}</td>
                  <td className="p-3">
                    {editable ? (
                      <div className="flex flex-wrap gap-2">
                        <DialogoConfirmacion
                          textoDisparador="Editar"
                          titulo={`Editar a ${p.nombre}`}
                          descripcion="Corrige nombre, carnet o grupo."
                        >
                          <FormularioParticipante eventoId={eventoId} participante={p} />
                        </DialogoConfirmacion>
                        {!p.esLider && (
                          <DialogoConfirmacion
                            textoDisparador="Marcar como líder"
                            titulo="Cambiar líder del grupo"
                            descripcion={`¿Hacer a ${p.nombre} líder del Grupo ${p.grupo}?${
                              liderActual ? ` ${liderActual.nombre} dejará de ser líder.` : ''
                            } El líder es quien sube el PDF del grupo.`}
                          >
                            <AccionConfirmada
                              accion={marcarLider}
                              eventoId={eventoId}
                              id={p.id}
                              texto="Confirmar"
                            />
                          </DialogoConfirmacion>
                        )}
                        {esDueno && (
                          <DialogoConfirmacion
                            textoDisparador="Eliminar"
                            varianteDisparador="peligro"
                            titulo={`¿Eliminar a ${p.nombre}?`}
                            descripcion="Se borran también las evaluaciones que dio y recibió. No se puede deshacer."
                          >
                            <AccionConfirmada
                              accion={eliminarParticipante}
                              eventoId={eventoId}
                              id={p.id}
                              texto="Eliminar participante"
                              variante="peligro"
                            />
                          </DialogoConfirmacion>
                        )}
                      </div>
                    ) : (
                      <span className="text-ink-muted">Evento cerrado</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
