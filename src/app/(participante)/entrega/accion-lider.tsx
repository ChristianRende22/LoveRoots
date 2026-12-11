'use client';

import { useActionState } from 'react';
import { Alerta } from '@/shared/ui/alerta';
import { Boton, type BotonProps } from '@/shared/ui/boton';
import type { EstadoEntrega } from './acciones';

/** Formulario de confirmar dentro de un diálogo, conectado a una acción del líder. */
export function AccionLider({
  accion,
  eventoId,
  texto,
  variante = 'acento',
  children,
}: {
  accion: (previo: EstadoEntrega, datos: FormData) => Promise<EstadoEntrega>;
  eventoId: string;
  texto: string;
  variante?: BotonProps['variante'];
  /** Campos extra (por ejemplo, el selector de a quién ceder). */
  children?: React.ReactNode;
}) {
  const [estado, enviar, enviando] = useActionState<EstadoEntrega, FormData>(accion, {});
  return (
    <form action={enviar} className="flex flex-col gap-3">
      <input type="hidden" name="eventoId" value={eventoId} />
      {children}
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
