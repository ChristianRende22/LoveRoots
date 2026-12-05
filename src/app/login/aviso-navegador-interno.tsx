'use client';

import { useSyncExternalStore } from 'react';
import { detectarNavegadorInterno } from '@/shared/lib/navegador-interno';
import { Alerta } from '@/shared/ui/alerta';

// El User-Agent no cambia durante la visita: "suscribirse" no hace nada.
const sinSuscripcion = () => () => {};

/**
 * Aviso de RF-01. Lee navigator.userAgent en el cliente.
 * useSyncExternalStore evita el desajuste servidor/cliente: en el servidor devuelve null
 * (no hay navegador) y en el cliente devuelve el nombre de la app si aplica.
 */
export function AvisoNavegadorInterno() {
  const app = useSyncExternalStore(
    sinSuscripcion,
    () => detectarNavegadorInterno(navigator.userAgent),
    () => null,
  );
  if (!app) return null;

  return (
    <div className="w-full max-w-[400px]">
      <Alerta tono="aviso" titulo={`¿Abriste este enlace desde ${app}?`}>
        El navegador de {app} no permite iniciar sesión con Google. Toca el menú (•••) y elige{' '}
        <strong>Abrir en Chrome o Safari</strong>.
      </Alerta>
    </div>
  );
}
