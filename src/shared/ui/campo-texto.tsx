import { useId, type InputHTMLAttributes } from 'react';
import { cn } from './cn';

export interface CampoTextoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  etiqueta: string;
  ayuda?: string;
  error?: string;
}

/**
 * Input con etiqueta, ayuda y error conectados por aria-describedby.
 * Así un lector de pantalla lee "Carnet, 8 dígitos numéricos, sin guiones" al enfocar.
 * Borde #6B7280 (4.8:1) en vez del #E5E7EB del export (1.24:1).
 */
export function CampoTexto({ etiqueta, ayuda, error, className, ...props }: CampoTextoProps) {
  const id = useId();
  const idAyuda = `${id}-ayuda`;
  const idError = `${id}-error`;
  const describedBy = [ayuda && idAyuda, error && idError].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {etiqueta}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'bg-surface text-ink placeholder:text-ink-muted min-h-11 rounded-lg border px-4 text-base',
          error ? 'border-2 border-[#B4234A]' : 'border-campo',
          className,
        )}
        {...props}
      />
      {ayuda && (
        <p id={idAyuda} className="text-ink-muted text-sm">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={idError} className="text-sm font-bold text-[#9F1239]">
          {error}
        </p>
      )}
    </div>
  );
}
