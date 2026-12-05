import { estadoDeFase, type NombreFase } from '@/modules/eventos/domain/fase';
import { cn } from './cn';

const COLOR: Record<NombreFase, string> = {
  borrador: 'bg-surface-container border border-campo',
  registro: 'bg-warning-container',
  evaluacion: 'bg-primary-container',
  cerrado: 'bg-success-container',
};

export function InsigniaFase({ fase }: { fase: NombreFase }) {
  return (
    <span
      className={cn('text-ink inline-flex rounded-full px-3 py-1 text-xs font-bold', COLOR[fase])}
    >
      {estadoDeFase(fase).etiqueta}
    </span>
  );
}
