import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { DatosEvento } from '../domain/datos-evento';
import type { Evento } from '../domain/evento';
import type { EventoRepository } from '../domain/evento-repository';
import { esNombreFase, type NombreFase } from '../domain/fase';

/** Forma de la fila en Postgres (snake_case). Se traduce a la entidad del dominio (camelCase). */
interface FilaEvento {
  id: string;
  nombre: string;
  descripcion: string | null;
  fase: string;
  fecha_limite: string | null;
  fecha_limite_pdf: string | null;
  cerrado_en: string | null;
}

const COLUMNAS = 'id, nombre, descripcion, fase, fecha_limite, fecha_limite_pdf, cerrado_en';

const aIso = (fecha: Date | null) => fecha?.toISOString() ?? null;

/** Dominio -> columnas. Un solo lugar para crear y editar (evita duplicar el mapeo). */
function aColumnas(datos: DatosEvento) {
  return {
    nombre: datos.nombre,
    descripcion: datos.descripcion,
    fecha_limite: aIso(datos.fechaLimite),
    fecha_limite_pdf: aIso(datos.fechaLimitePdf),
  };
}

/**
 * Data Mapper: aísla el formato de la base (snake_case, fechas como string) del dominio.
 * Si se renombra una columna, solo cambia este archivo.
 */
function aEvento(fila: FilaEvento): Evento {
  if (!esNombreFase(fila.fase)) throw new Error(`Fase desconocida en la base: ${fila.fase}`);
  return {
    id: fila.id,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    fase: fila.fase,
    fechaLimite: fila.fecha_limite ? new Date(fila.fecha_limite) : null,
    fechaLimitePdf: fila.fecha_limite_pdf ? new Date(fila.fecha_limite_pdf) : null,
    cerradoEn: fila.cerrado_en ? new Date(fila.cerrado_en) : null,
  };
}

export class SupabaseEventoRepository implements EventoRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async listar(): Promise<Evento[]> {
    const { data, error } = await this.db
      .from('eventos')
      .select(COLUMNAS)
      .order('creado_en', { ascending: false })
      .returns<FilaEvento[]>();
    if (error) throw new Error(error.message);
    return data.map(aEvento);
  }

  async obtener(id: string): Promise<Evento | null> {
    const { data, error } = await this.db
      .from('eventos')
      .select(COLUMNAS)
      .eq('id', id)
      .maybeSingle<FilaEvento>();
    if (error) throw new Error(error.message);
    return data ? aEvento(data) : null;
  }

  async listarAbiertosParaVincular(): Promise<Evento[]> {
    const { data, error } = await this.db
      .from('eventos')
      .select(COLUMNAS)
      .in('fase', ['registro', 'evaluacion'])
      .order('creado_en', { ascending: false })
      .returns<FilaEvento[]>();
    if (error) throw new Error(error.message);
    return data.map(aEvento);
  }

  async crear(datos: DatosEvento): Promise<Evento> {
    const { data, error } = await this.db
      .from('eventos')
      .insert(aColumnas(datos))
      .select(COLUMNAS)
      .single<FilaEvento>();
    if (error) throw new Error(error.message);
    return aEvento(data);
  }

  async actualizarFase(id: string, fase: NombreFase): Promise<void> {
    // El trigger validar_transicion_fase vuelve a revisar la transición en la base.
    const { error } = await this.db.from('eventos').update({ fase }).eq('id', id);
    if (error) throw new Error(error.message);
  }

  async actualizarDatos(id: string, datos: DatosEvento): Promise<void> {
    const { error } = await this.db.from('eventos').update(aColumnas(datos)).eq('id', id);
    if (error) throw new Error(error.message);
  }

  async eliminar(id: string): Promise<void> {
    // La política RLS eventos_delete solo deja borrar a dueños; si no, borra 0 filas sin error.
    // Por eso se pide la fila borrada y se revisa que exista.
    const { data, error } = await this.db.from('eventos').delete().eq('id', id).select('id');
    if (error) throw new Error(error.message);
    if (data.length === 0) throw new Error('No se pudo eliminar el evento (¿sin permiso?).');
  }
}
