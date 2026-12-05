import type { DatosEvento } from './datos-evento';
import type { Evento } from './evento';
import type { NombreFase } from './fase';

/**
 * Patrón: Repository (puerto del dominio).
 *
 * El dominio y los casos de uso dependen de ESTA interfaz, no de Supabase (Dependency Inversion).
 * Beneficios concretos:
 *  - En los tests usamos una implementación en memoria: tests rápidos y sin base de datos.
 *  - Si mañana cambia Supabase por otra cosa, solo se reescribe infrastructure/.
 */
export interface EventoRepository {
  listar(): Promise<Evento[]>;
  obtener(id: string): Promise<Evento | null>;
  /** Eventos donde un participante puede vincularse ahora (Registro o Evaluación). */
  listarAbiertosParaVincular(): Promise<Evento[]>;
  crear(datos: DatosEvento): Promise<Evento>;
  actualizarDatos(id: string, datos: DatosEvento): Promise<void>;
  actualizarFase(id: string, fase: NombreFase): Promise<void>;
  /** Borra el evento y, en cascada, grupos, participantes y evaluaciones. */
  eliminar(id: string): Promise<void>;
}
