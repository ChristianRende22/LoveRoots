'use client';

import { useActionState } from 'react';
import { Alerta } from '@/shared/ui/alerta';
import { Boton, type BotonProps } from '@/shared/ui/boton';
import { type EstadoParticipante } from './acciones-participantes';

/** Botón de confirmar dentro de un diálogo, conectado a un server action con {eventoId, id}. */
export function AccionConfirmada({
  accion,
  eventoId,
  id,
  texto,
  variante = 'acento',
}: {
  accion: (previo: EstadoParticipante, datos: FormData) => Promise<EstadoParticipante>;
  eventoId: string;
  id: string;
  texto: string;
  variante?: BotonProps['variante'];
}) {
  const [estado, enviar, enviando] = useActionState<EstadoParticipante, FormData>(accion, {});
  return (
    <form action={enviar} className="flex flex-col gap-3">
      <input type="hidden" name="eventoId" value={eventoId} />
      <input type="hidden" name="id" value={id} />
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      {estado.exito && <Alerta tono="exito">{estado.exito}</Alerta>}
      <Boton
        type="submit"
        variante={variante}
        anchoCompleto
        disabled={enviando || Boolean(estado.exito)}
      >
        {texto}
      </Boton>
    </form>
  );
}
