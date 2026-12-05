import { err, ok, type Result } from '@/shared/domain/result';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import {
  validarDatosEvento,
  type DatosEvento,
  type ErrorDatosEvento,
} from '../domain/datos-evento';
import type { EventoRepository } from '../domain/evento-repository';

export type ErrorEditarEvento = ErrorDatosEvento | 'EVENTO_NO_EXISTE' | 'FALTA_FECHA_LIMITE';

/**
 * Caso de uso: editar nombre, descripción y fechas (RF-24).
 * Ampliar la fecha límite de un evento en Evaluación "reabre" el envío para quien no terminó,
 * porque la base compara contra fecha_limite en cada envío. No hace falta lógica extra.
 */
export class EditarEvento {
  constructor(
    private readonly eventos: EventoRepository,
    private readonly historial: HistorialRepository,
    private readonly reloj: () => Date = () => new Date(),
  ) {}

  async ejecutar(eventoId: string, entrada: DatosEvento): Promise<Result<void, ErrorEditarEvento>> {
    const evento = await this.eventos.obtener(eventoId);
    if (!evento) return err('EVENTO_NO_EXISTE');

    const datos = validarDatosEvento(entrada, this.reloj());
    if (!datos.ok) return datos;
    // En Evaluación la fecha límite es obligatoria (también lo exige un CHECK en la base).
    if (evento.fase === 'evaluacion' && !datos.value.fechaLimite) return err('FALTA_FECHA_LIMITE');

    await this.eventos.actualizarDatos(eventoId, datos.value);
    await this.historial.registrar({
      accion: 'evento.editar',
      eventoId,
      detalle: {
        nombre: datos.value.nombre,
        fechaLimiteAntes: evento.fechaLimite?.toISOString() ?? null,
        fechaLimiteNueva: datos.value.fechaLimite?.toISOString() ?? null,
      },
    });
    return ok(undefined);
  }
}
