import type { ButtonHTMLAttributes } from 'react';
import { cn } from './cn';

type Variante = 'primario' | 'secundario' | 'acento' | 'texto' | 'peligro';

const ESTILOS: Record<Variante, string> = {
  // Texto oscuro sobre pastel: 7.6:1 (primary) y 7.3:1 (accent). Nunca texto blanco.
  primario: 'bg-primary text-ink hover:bg-primary-container',
  acento: 'bg-accent text-ink hover:bg-accent-container',
  secundario: 'bg-surface text-ink border border-campo hover:bg-surface-container',
  texto: 'text-ink underline-offset-4 hover:underline',
  // Acciones irreversibles: fondo rojo claro + borde rojo oscuro (texto oscuro, 7:1).
  peligro: 'bg-error-container text-ink border-2 border-[#9F1239] hover:bg-surface',
};

export interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  anchoCompleto?: boolean;
}

/** Botón base. min-h-11 = 44px de área táctil, como pide el design system. */
export function Boton({
  variante = 'primario',
  anchoCompleto,
  className,
  type = 'button',
  ...props
}: BotonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-bold',
        'transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-60',
        ESTILOS[variante],
        anchoCompleto && 'w-full',
        className,
      )}
      {...props}
    />
  );
}
