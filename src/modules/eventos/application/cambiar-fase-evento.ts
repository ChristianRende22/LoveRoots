import { err, ok, type Result } from '@/shared/domain/result';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import type { EventoRepository } from '../domain/evento-repository';
import { puedeTransicionar, type NombreFase } from '../domain/fase';

export type ErrorCambiarFase =
  'EVENTO_NO_EXISTE' | 'TRANSICION_NO_PERMITIDA' | 'FALTA_FECHA_LIMITE' | 'FECHA_LIMITE_VENCIDA';

/**
 * Caso de uso: mover un evento de fase (NUEVO-01).
 * La regla de "a qué fase se puede pasar" la decide el State (fase.ts), no este archivo.
 * Aquí solo se orquesta: cargar, preguntar al dominio, guardar, registrar en historial.
 */
export class CambiarFaseEvento {
  constructor(
    private readonly eventos: EventoRepository,
    private readonly historial: HistorialRepository,
    private readonly reloj: () => Date = () => new Date(),
  ) {}

  async ejecutar(eventoId: string, hacia: NombreFase): Promise<Result<void, ErrorCambiarFase>> {
    const evento = await this.eventos.obtener(eventoId);
    if (!evento) return err('EVENTO_NO_EXISTE');
    if (!puedeTransicionar(evento.fase, hacia)) return err('TRANSICION_NO_PERMITIDA');

    // Abrir (o reabrir) la evaluación exige una fecha límite futura (RF-24, RF-25).
    if (hacia === 'evaluacion') {
      if (!evento.fechaLimite) return err('FALTA_FECHA_LIMITE');
      if (evento.fechaLimite.getTime() <= this.reloj().getTime())
        return err('FECHA_LIMITE_VENCIDA');
    }

    await this.eventos.actualizarFase(eventoId, hacia);
    await this.historial.registrar({
      accion: 'evento.cambiar_fase',
      eventoId,
      detalle: { desde: evento.fase, hacia },
    });
    return ok(undefined);
  }
}
