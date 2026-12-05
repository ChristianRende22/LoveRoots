'use client';

import { useEffect } from 'react';
import { borrarBorrador, claveBorrador } from '@/modules/evaluaciones/ui/borrador';

/** Tras un envío exitoso, el borrador local ya no sirve: se borra del dispositivo. */
export function LimpiarBorrador({
  eventoId,
  evaluadoId,
}: {
  eventoId: string;
  evaluadoId: string;
}) {
  useEffect(() => {
    borrarBorrador(window.localStorage, claveBorrador(eventoId, evaluadoId));
  }, [eventoId, evaluadoId]);
  return null;
}
