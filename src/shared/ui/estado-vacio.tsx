import type { ReactNode } from 'react';
import { Tarjeta } from './tarjeta';

/**
 * "Estados vacíos del participante" (diseño v2): sin evento, aún no abre, ya cerró.
 * Un solo componente para los tres: cambia el texto, no la estructura.
 */
export function EstadoVacio({
  titulo,
  texto,
  insignia,
  conCerrarSesion,
}: {
  titulo: string;
  texto: string;
  insignia?: ReactNode;
  conCerrarSesion?: boolean;
}) {
  return (
    <Tarjeta className="flex flex-col items-center gap-4 py-10 text-center">
      <span aria-hidden="true" className="text-5xl">
        🌱
      </span>
      {insignia}
      <h2 className="text-title font-bold">{titulo}</h2>
      <p className="text-ink-muted max-w-sm">{texto}</p>
      {conCerrarSesion && (
        <form action="/auth/cerrar-sesion" method="post">
          <button
            type="submit"
            className="border-campo min-h-11 rounded-lg border px-5 text-sm font-bold"
          >
            Cerrar sesión
          </button>
        </form>
      )}
    </Tarjeta>
  );
}
