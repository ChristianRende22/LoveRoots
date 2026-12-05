import type { ReactNode } from 'react';
import { cn } from './cn';

type Tono = 'info' | 'exito' | 'error' | 'aviso';

const ESTILOS: Record<Tono, string> = {
  info: 'bg-primary-container',
  exito: 'bg-success-container',
  error: 'bg-error-container',
  aviso: 'bg-warning-container',
};

/**
 * Mensaje en caja de color claro con texto oscuro (más de 5:1 en todos los tonos).
 * Los errores usan role="alert" para que el lector de pantalla los anuncie al aparecer.
 */
export function Alerta({
  tono = 'info',
  titulo,
  children,
}: {
  tono?: Tono;
  titulo?: string;
  children: ReactNode;
}) {
  return (
    <div
      role={tono === 'error' ? 'alert' : 'status'}
      className={cn('text-ink flex flex-col gap-1 rounded-lg p-4', ESTILOS[tono])}
    >
      {titulo && <p className="font-bold">{titulo}</p>}
      <div className="text-sm">{children}</div>
    </div>
  );
}
