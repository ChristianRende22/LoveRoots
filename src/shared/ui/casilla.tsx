import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

export interface CasillaProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  children: ReactNode;
}

/**
 * Checkbox nativo (accesible por defecto) con accent-color oscuro.
 * Arreglo de accesibilidad: en el export la casilla marcada era celeste con check blanco (1.9:1).
 * Con accent-color ink, el navegador pinta fondo oscuro y check blanco: más de 14:1.
 */
export function Casilla({ children, className, ...props }: CasillaProps) {
  const id = useId();
  return (
    <div className={`flex items-start gap-3 ${className ?? ''}`}>
      <input id={id} type="checkbox" className="accent-ink mt-0.5 size-5 shrink-0" {...props} />
      <label htmlFor={id} className="text-base">
        {children}
      </label>
    </div>
  );
}
