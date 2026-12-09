import type { EventoRepository } from '@/modules/eventos/domain/evento-repository';
import type { HistorialRepository } from '@/modules/historial/domain/historial-repository';
import type {
  AvisoRegistroTardio,
  AvisosRegistroTardioRepository,
  EnviadorCorreo,
} from '../domain/correo';
import { correoNuevosCompaneros } from '../domain/plantillas';
import type { ConfigAvisos } from './enviar-avisos';

export interface ResumenRegistrosTardios {
  /** Personas a las que había que avisar. */
  avisos: number;
  enviados: number;
  fallidos: number;
  /** Aviso de un evento que ya no existe (se borró entre el registro y el cron). */
  omitidos: number;
}

/**
 * NUEVO-07, momento 2: avisa a quien ya había completado que llegaron compañeros nuevos a su
 * grupo (y por eso le vuelven a faltar evaluaciones). Lo corre el cron.
 *
 * La base ya entrega los avisos AGRUPADOS (una persona, un total de recién llegados) y solo los
 * que siguen vigentes (evento en Evaluación, antes de la fecha límite, con algo pendiente).
 * Aquí solo se arma y se envía cada correo. Un correo que falla no detiene a los demás.
 */
export class AvisarRegistrosTardios {
  constructor(
    private readonly cola: AvisosRegistroTardioRepository,
    private readonly eventos: EventoRepository,
    private readonly enviador: EnviadorCorreo,
    private readonly historial: HistorialRepository,
    private readonly config: ConfigAvisos,
  ) {}

  async ejecutar(): Promise<ResumenRegistrosTardios> {
    const avisos = await this.cola.reclamar();
    const resumen: ResumenRegistrosTardios = {
      avisos: avisos.length,
      enviados: 0,
      fallidos: 0,
      omitidos: 0,
    };

    for (const [eventoId, delEvento] of this.porEvento(avisos)) {
      const evento = await this.eventos.obtener(eventoId);
      if (!evento?.fechaLimite) {
        resumen.omitidos += delEvento.length;
        continue;
      }
      const datos = {
        nombreEvento: evento.nombre,
        fechaLimite: this.config.formatearFecha(evento.fechaLimite),
        urlApp: this.config.urlApp,
      };

      let enviados = 0;
      let fallidos = 0;
      // Uno por uno (no Promise.all): Gmail corta conexiones si se le abren muchas a la vez.
      for (const { destinatario } of delEvento) {
        try {
          await this.enviador.enviar(correoNuevosCompaneros(destinatario, datos));
          enviados++;
        } catch {
          fallidos++;
        }
      }
      resumen.enviados += enviados;
      resumen.fallidos += fallidos;
      await this.historial.registrar({
        accion: 'correo.registro_tardio',
        eventoId,
        detalle: { enviados, fallidos },
      });
    }
    return resumen;
  }

  /** Agrupa por evento para dejar UNA entrada de historial por evento, no una por persona. */
  private porEvento(avisos: AvisoRegistroTardio[]): Map<string, AvisoRegistroTardio[]> {
    const grupos = new Map<string, AvisoRegistroTardio[]>();
    for (const aviso of avisos) {
      grupos.set(aviso.eventoId, [...(grupos.get(aviso.eventoId) ?? []), aviso]);
    }
    return grupos;
  }
}
