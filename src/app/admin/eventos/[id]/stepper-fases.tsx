import { NOMBRES_FASE, estadoDeFase, type NombreFase } from '@/modules/eventos/domain/fase';
import { cn } from '@/shared/ui/cn';

/**
 * Stepper de 4 pasos (diseño v2). Es una lista ordenada con aria-current="step" en la fase
 * actual: un lector de pantalla dice "paso 2 de 4, actual". El estado no depende solo del color
 * (WCAG 1.4.1): los pasos hechos llevan ✓ y el actual va en negrita con borde.
 */
export function StepperFases({ fase }: { fase: NombreFase }) {
  const actual = NOMBRES_FASE.indexOf(fase);
  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm" aria-label="Fases del evento">
      {NOMBRES_FASE.map((nombre, i) => {
        const hecho = i < actual;
        const esActual = i === actual;
        return (
          <li
            key={nombre}
            aria-current={esActual ? 'step' : undefined}
            className="flex items-center gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-7 items-center justify-center rounded-full text-xs font-bold',
                hecho && 'bg-success-container',
                esActual && 'bg-primary border-ink border-2',
                !hecho && !esActual && 'border-campo border',
              )}
            >
              {hecho ? '✓' : i + 1}
            </span>
            <span className={cn(esActual ? 'font-extrabold' : 'text-ink-muted')}>
              {estadoDeFase(nombre).etiqueta}
              {hecho && <span className="sr-only"> (completada)</span>}
            </span>
            {i < NOMBRES_FASE.length - 1 && (
              <span aria-hidden="true" className="bg-campo mx-1 h-px w-6" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
