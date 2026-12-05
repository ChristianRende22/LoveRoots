import type { HTMLAttributes } from 'react';
import { cn } from './cn';

/** Tarjeta del design system: fondo #F9FAFB, borde sutil, esquinas de 16px, sin sombras. */
export function Tarjeta({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('border-outline bg-surface-container rounded-lg border p-6', className)}
      {...props}
    />
  );
}
