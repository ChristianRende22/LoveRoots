'use client';

import { useId } from 'react';

export interface EscalaNotaProps {
  /** name del grupo de radios; también es el nombre del campo en el FormData. */
  nombre: string;
  titulo: string;
  descripcion: string;
  valor: number | null;
  onCambio: (valor: number) => void;
  /** Mensaje de error (por ejemplo "Elige una nota del 1 al 10."). */
  error?: string;
}

const NOTAS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/**
 * Escala del 1 al 10 para un criterio (RF-08).
 *
 * Por qué radios nativos y no botones con aria-pressed (como venía en Stitch):
 *  - fieldset + legend + radios = un "radiogroup" real: el lector de pantalla dice
 *    "Comunicación, 7, botón de opción, 7 de 10".
 *  - Flechas del teclado para cambiar la nota sin código extra.
 *  - Funciona dentro de un <form> sin JavaScript (progressive enhancement).
 *
 * Arreglo de accesibilidad: la nota elegida no se distingue solo por el color celeste (1.9:1);
 * además lleva borde oscuro de 2px y texto en negrita.
 */
export function EscalaNota({
  nombre,
  titulo,
  descripcion,
  valor,
  onCambio,
  error,
}: EscalaNotaProps) {
  const id = useId();
  return (
    <fieldset
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className={[
        'bg-surface-container flex flex-col gap-4 rounded-lg border p-4',
        error ? 'border-2 border-[#B4234A]' : 'border-outline',
      ].join(' ')}
    >
      <legend className="sr-only">{titulo}</legend>
      <div aria-hidden="true" className="flex flex-col gap-1">
        <span className="text-base font-bold">{titulo}</span>
        <span className="text-ink-muted text-sm">{descripcion}</span>
      </div>
      <p id={`${id}-desc`} className="sr-only">
        {descripcion}
      </p>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10" aria-describedby={`${id}-desc`}>
        {NOTAS.map((nota) => (
          <label key={nota} className="relative">
            <input
              type="radio"
              name={nombre}
              value={nota}
              checked={valor === nota}
              onChange={() => onCambio(nota)}
              className="peer sr-only"
              required
            />
            <span
              className={[
                'flex min-h-11 cursor-pointer items-center justify-center rounded-full border text-sm tabular-nums',
                'border-campo bg-surface transition-colors duration-150',
                'peer-checked:border-ink peer-checked:bg-primary peer-checked:border-2 peer-checked:font-extrabold',
                // El input está oculto visualmente, así que el foco se dibuja en la pastilla.
                'peer-focus-visible:outline-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2',
              ].join(' ')}
            >
              {nota}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-sm font-bold text-[#9F1239]">
          {error}
        </p>
      )}
    </fieldset>
  );
}
