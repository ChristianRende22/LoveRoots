import type { EventosPorCerrarRepository } from '../domain/correo';
import type { AvisoPorEvento } from './enviar-avisos';

export interface ResumenRecordatorios {
  /** Eventos que se reclamaron en esta ejecución. */
  eventos: number;
  enviados: number;
  fallidos: number;
  /** Evento que dejó de estar en Evaluación (o ya no existe) entre reclamarlo y avisar. */
  omitidos: number;
  /** Evento donde el aviso lanzó un error inesperado (se sigue con los demás). */
  errores: number;
}

/**
 * Lo que corre el cron: pide los eventos que cierran pronto y manda el recordatorio de cada uno.
 * Un evento que falla no detiene a los demás. Si el correo de algún evento falla, ya quedó
 * marcado como avisado; para reintentarlo está el botón "Recordar a pendientes" del panel.
 */
export class RecordarCierresProximos {
  constructor(
    private readonly porCerrar: EventosPorCerrarRepository,
    private readonly recordar: AvisoPorEvento,
  ) {}

  async ejecutar(): Promise<ResumenRecordatorios> {
    const ids = await this.porCerrar.reclamar();
    const resumen: ResumenRecordatorios = {
      eventos: ids.length,
      enviados: 0,
      fallidos: 0,
      omitidos: 0,
      errores: 0,
    };
    for (const id of ids) {
      try {
        const r = await this.recordar.ejecutar(id);
        if (!r.ok) {
          resumen.omitidos++;
          continue;
        }
        resumen.enviados += r.value.enviados;
        resumen.fallidos += r.value.fallidos;
      } catch (e) {
        console.error(`Recordatorio del evento ${id} falló:`, e);
        resumen.errores++;
      }
    }
    return resumen;
  }
}
