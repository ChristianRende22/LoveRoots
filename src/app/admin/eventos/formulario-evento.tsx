'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Alerta } from '@/shared/ui/alerta';
import { AreaTexto } from '@/shared/ui/area-texto';
import { Boton } from '@/shared/ui/boton';
import { CampoTexto } from '@/shared/ui/campo-texto';
import { crearEvento, editarEvento, type EstadoFormulario } from '../acciones';

/** Valores ya listos para los inputs (las fechas como "2027-01-10T23:59" en hora local). */
export interface ValoresEvento {
  id: string;
  nombre: string;
  descripcion: string;
  fechaLimite: string;
  fechaLimitePdf: string;
}

/**
 * "Crear evento" / "Editar evento" (diseño v2). Un solo formulario para los dos modos:
 * sin `evento` crea, con `evento` edita. Evita dos componentes casi iguales.
 */
export function FormularioEvento({ evento }: { evento?: ValoresEvento }) {
  const editando = Boolean(evento);
  const [estado, accion, enviando] = useActionState<EstadoFormulario, FormData>(
    editando ? editarEvento : crearEvento,
    {},
  );

  return (
    <form action={accion} className="flex max-w-2xl flex-col gap-5">
      {evento && <input type="hidden" name="eventoId" value={evento.id} />}
      <CampoTexto
        etiqueta="Nombre del evento"
        name="nombre"
        maxLength={120}
        required
        defaultValue={evento?.nombre}
        placeholder="Reclutamiento Enero 2027"
      />
      <AreaTexto
        etiqueta="Descripción (opcional)"
        name="descripcion"
        maxLength={500}
        defaultValue={evento?.descripcion}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <CampoTexto
          etiqueta="Fecha y hora límite de evaluación"
          name="fechaLimite"
          type="datetime-local"
          defaultValue={evento?.fechaLimite}
          ayuda="Hora de El Salvador. Obligatoria para abrir la evaluación."
        />
        <CampoTexto
          etiqueta="Fecha límite de entrega del PDF"
          name="fechaLimitePdf"
          type="datetime-local"
          defaultValue={evento?.fechaLimitePdf}
          ayuda="Opcional. Hora de El Salvador."
        />
      </div>
      <Alerta tono="info">
        {editando
          ? 'Cambiar la fecha límite reabre el envío para quien no ha terminado.'
          : 'El evento se crea en fase Borrador.'}
      </Alerta>
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      <div className="flex flex-wrap gap-3">
        <Link
          href={evento ? `/admin/eventos/${evento.id}` : '/admin'}
          className="border-campo inline-flex min-h-11 items-center rounded-lg border px-5 text-sm font-bold"
        >
          Cancelar
        </Link>
        <Boton type="submit" variante="acento" disabled={enviando}>
          {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Crear evento'}
        </Boton>
      </div>
    </form>
  );
}
