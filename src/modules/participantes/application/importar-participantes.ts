import { err, ok, type Result } from '@/shared/domain/result';
import { estadoDeFase } from '@/modules/eventos/domain/fase';
import type { EventoRepository } from '@/modules/eventos/domain/evento-repository';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import type { ParticipanteRepository } from '../domain/participante-repository';
import { validarImportacion, type FilaCruda } from '../domain/validacion-importacion';

export type ErrorImportacion =
  'EVENTO_NO_EXISTE' | 'FASE_NO_PERMITE_IMPORTAR' | 'SIN_FILAS_VALIDAS';

/** Límite de la pantalla "Subir archivo": hasta 500 participantes por carga. */
export const MAXIMO_FILAS_IMPORTACION = 500;

/**
 * Caso de uso: importar la lista validada (NUEVO-05).
 * Recibe las filas crudas y vuelve a validarlas aquí (nunca confiar en lo que validó el navegador).
 * Importa solo las válidas, igual que el botón "Importar 108 participantes" del diseño.
 */
export class ImportarParticipantes {
  constructor(
    private readonly eventos: EventoRepository,
    private readonly participantes: ParticipanteRepository,
    private readonly historial: HistorialRepository,
  ) {}

  async ejecutar(
    eventoId: string,
    filasCrudas: FilaCruda[],
  ): Promise<Result<{ importados: number; omitidos: number }, ErrorImportacion>> {
    const evento = await this.eventos.obtener(eventoId);
    if (!evento) return err('EVENTO_NO_EXISTE');
    if (!estadoDeFase(evento.fase).permiteImportar) return err('FASE_NO_PERMITE_IMPORTAR');

    const { validas, totalConErrores } = validarImportacion(
      filasCrudas.slice(0, MAXIMO_FILAS_IMPORTACION),
    );
    if (validas.length === 0) return err('SIN_FILAS_VALIDAS');

    const importados = await this.participantes.importar(eventoId, validas);
    await this.historial.registrar({
      accion: 'participantes.importar',
      eventoId,
      detalle: { importados, omitidos: totalConErrores },
    });
    return ok({ importados, omitidos: totalConErrores });
  }
}
