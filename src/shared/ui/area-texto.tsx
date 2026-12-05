import { useId, type TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

export interface AreaTextoProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  etiqueta: string;
  ayuda?: string;
}

/** Igual que CampoTexto pero multilínea (descripción del evento). Mismo borde accesible #6B7280. */
export function AreaTexto({ etiqueta, ayuda, className, ...props }: AreaTextoProps) {
  const id = useId();
  const idAyuda = `${id}-ayuda`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {etiqueta}
      </label>
      <textarea
        id={id}
        aria-describedby={ayuda ? idAyuda : undefined}
        className={cn(
          'bg-surface text-ink placeholder:text-ink-muted border-campo min-h-24 rounded-lg border px-4 py-3 text-base',
          className,
        )}
        {...props}
      />
      {ayuda && (
        <p id={idAyuda} className="text-ink-muted text-sm">
          {ayuda}
        </p>
      )}
    </div>
  );
}
