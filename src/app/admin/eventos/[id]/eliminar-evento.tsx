'use client';

import { useActionState } from 'react';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { CampoTexto } from '@/shared/ui/campo-texto';
import { DialogoConfirmacion } from '@/shared/ui/dialogo-confirmacion';
import { eliminarEvento, type EstadoFormulario } from '../../acciones';

/** "Eliminar evento" (solo dueño, diseño v2): hay que escribir el nombre exacto para confirmar. */
export function EliminarEvento({ eventoId, nombre }: { eventoId: string; nombre: string }) {
  const [estado, accion, enviando] = useActionState<EstadoFormulario, FormData>(eliminarEvento, {});
  return (
    <DialogoConfirmacion
      textoDisparador="Eliminar evento"
      varianteDisparador="peligro"
      titulo="Eliminar evento"
      descripcion={
        <p>
          Esta acción no se puede deshacer. Escribe <strong className="text-ink">{nombre}</strong>{' '}
          para confirmar.
        </p>
      }
    >
      <form action={accion} className="flex flex-col gap-4">
        <input type="hidden" name="eventoId" value={eventoId} />
        <CampoTexto etiqueta="Nombre del evento" name="confirmacion" required autoComplete="off" />
        {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
        <Boton type="submit" variante="peligro" anchoCompleto disabled={enviando}>
          {enviando ? 'Eliminando…' : 'Eliminar evento'}
        </Boton>
      </form>
    </DialogoConfirmacion>
  );
}
