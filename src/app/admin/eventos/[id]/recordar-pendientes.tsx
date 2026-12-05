'use client';

import { useActionState } from 'react';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { DialogoConfirmacion } from '@/shared/ui/dialogo-confirmacion';
import { recordarPendientes, type EstadoFormulario } from '../../acciones';

/** Aviso 4 de NUEVO-07: correo manual a quien le faltan evaluaciones. */
export function RecordarPendientes({ eventoId }: { eventoId: string }) {
  const [estado, accion, enviando] = useActionState<EstadoFormulario, FormData>(
    recordarPendientes,
    {},
  );
  return (
    <div className="flex flex-col gap-3">
      <DialogoConfirmacion
        textoDisparador={enviando ? 'Enviando…' : 'Recordar a pendientes'}
        titulo="¿Recordar a pendientes?"
        descripcion="Se enviará un correo a cada participante registrado que todavía tenga evaluaciones sin enviar, con cuántas le faltan."
        deshabilitado={enviando}
      >
        <form action={accion}>
          <input type="hidden" name="eventoId" value={eventoId} />
          <Boton type="submit" variante="acento" anchoCompleto disabled={enviando}>
            Enviar recordatorio
          </Boton>
        </form>
      </DialogoConfirmacion>
      {estado.exito && <Alerta tono="exito">{estado.exito}</Alerta>}
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
    </div>
  );
}
