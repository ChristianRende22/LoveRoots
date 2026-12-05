import { err, ok, type Result } from '@/shared/domain/result';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import type { EventoRepository } from '../domain/evento-repository';

export type ErrorEliminarEvento = 'EVENTO_NO_EXISTE' | 'CONFIRMACION_NO_COINCIDE';

/**
 * Caso de uso: eliminar un evento completo (RF-26, solo dueños).
 * Es irreversible, por eso se exige escribir el nombre exacto del evento (diseño v2).
 * Que sea dueño lo valida el server action (requerirDueno) y, de nuevo, la política RLS.
 */
export class EliminarEvento {
  constructor(
    private readonly eventos: EventoRepository,
    private readonly historial: HistorialRepository,
  ) {}

  async ejecutar(
    eventoId: string,
    confirmacion: string,
  ): Promise<Result<void, ErrorEliminarEvento>> {
    const evento = await this.eventos.obtener(eventoId);
    if (!evento) return err('EVENTO_NO_EXISTE');
    if (confirmacion.trim() !== evento.nombre) return err('CONFIRMACION_NO_COINCIDE');

    // Primero el historial: después de borrar, el evento_id del historial queda en null,
    // por eso el nombre se guarda en el detalle.
    await this.historial.registrar({
      accion: 'evento.eliminar',
      eventoId,
      detalle: { nombre: evento.nombre },
    });
    await this.eventos.eliminar(eventoId);
    return ok(undefined);
  }
}
