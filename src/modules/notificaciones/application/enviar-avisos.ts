import { err, ok, type Result } from '@/shared/domain/result';
import type { EventoRepository } from '@/modules/eventos/domain/evento-repository';
import type {
  AccionHistorial,
  HistorialRepository,
} from '@/modules/historial/domain/historial-repository';
import type {
  Correo,
  DestinatariosRepository,
  Destinatario,
  EnviadorCorreo,
} from '../domain/correo';
import { correoApertura, correoRecordatorio, type DatosAviso } from '../domain/plantillas';

export type ErrorAviso = 'EVENTO_NO_EXISTE' | 'EVENTO_NO_EN_EVALUACION';
export interface ResumenEnvio {
  enviados: number;
  fallidos: number;
}

/** Lo que otros casos de uso necesitan de un aviso: ejecutarlo para un evento. */
export interface AvisoPorEvento {
  ejecutar(eventoId: string): Promise<Result<ResumenEnvio, ErrorAviso>>;
}

/** Configuración que no sale de la base: la URL pública y cómo se formatea la fecha. */
export interface ConfigAvisos {
  urlApp: string;
  formatearFecha: (fecha: Date) => string;
}

/**
 * Patrón: Template Method (versión con composición).
 * Los dos avisos hacen lo mismo (validar evento, buscar destinatarios, armar correo, enviar uno
 * por uno, contar fallos, dejar historial) y solo cambian 3 cosas: a quién, qué plantilla y
 * qué acción se registra. Esa parte variable entra como parámetros del constructor.
 * Smell que evita: Duplicated Code entre NotificarApertura y RecordarPendientes.
 */
abstract class EnviarAvisos {
  protected abstract readonly soloPendientes: boolean;
  protected abstract readonly accion: AccionHistorial;
  protected abstract armar(d: Destinatario, datos: DatosAviso): Correo;

  constructor(
    private readonly eventos: EventoRepository,
    private readonly destinatarios: DestinatariosRepository,
    private readonly enviador: EnviadorCorreo,
    private readonly historial: HistorialRepository,
    private readonly config: ConfigAvisos,
  ) {}

  async ejecutar(eventoId: string): Promise<Result<ResumenEnvio, ErrorAviso>> {
    const evento = await this.eventos.obtener(eventoId);
    if (!evento) return err('EVENTO_NO_EXISTE');
    if (evento.fase !== 'evaluacion' || !evento.fechaLimite) return err('EVENTO_NO_EN_EVALUACION');

    const datos: DatosAviso = {
      nombreEvento: evento.nombre,
      fechaLimite: this.config.formatearFecha(evento.fechaLimite),
      urlApp: this.config.urlApp,
    };
    const lista = await this.destinatarios.listar(eventoId, this.soloPendientes);

    // Uno por uno (no Promise.all): Gmail corta conexiones si se le abren muchas a la vez.
    // Un fallo no detiene a los demás: se cuenta y se sigue.
    let enviados = 0;
    let fallidos = 0;
    for (const d of lista) {
      try {
        await this.enviador.enviar(this.armar(d, datos));
        enviados++;
      } catch {
        fallidos++;
      }
    }
    await this.historial.registrar({
      accion: this.accion,
      eventoId,
      detalle: { enviados, fallidos },
    });
    return ok({ enviados, fallidos });
  }
}

/** Aviso al abrir la evaluación: a todos los registrados. */
export class NotificarAperturaEvaluacion extends EnviarAvisos {
  protected readonly soloPendientes = false;
  protected readonly accion = 'correo.apertura';
  protected armar = correoApertura;
}

/** Botón "Recordar a pendientes": solo a quien le falta algo, con su conteo. */
export class RecordarPendientes extends EnviarAvisos {
  protected readonly soloPendientes = true;
  protected readonly accion = 'correo.recordatorio';
  protected armar = correoRecordatorio;
}

/**
 * NUEVO-07, momento 3: recordatorio automático antes del cierre. Mismo envío que el botón
 * manual (solo a quien le falta algo); cambia la acción del historial para distinguirlo.
 */
export class RecordarCierre24h extends EnviarAvisos {
  protected readonly soloPendientes = true;
  protected readonly accion = 'correo.recordatorio_24h';
  protected armar = correoRecordatorio;
}
