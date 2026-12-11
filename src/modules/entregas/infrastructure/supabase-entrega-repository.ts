import 'server-only';
import { err, ok, type Result } from '@/shared/domain/result';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import {
  nombreArchivoEntrega,
  type ErrorEntrega,
  type FilaEntregaAdmin,
  type MiembroEquipo,
  type VersionAnterior,
  type VersionEntrega,
} from '../domain/entrega';
import type { EntregaRepository } from '../domain/entrega-repository';

const BUCKET = 'entregas';
/** Duración de la URL de descarga: lo justo para que el navegador la use. */
const SEGUNDOS_DESCARGA = 60;

const CODIGOS: readonly ErrorEntrega[] = [
  'NO_AUTORIZADO',
  'FUERA_DE_FASE',
  'YA_HAY_LIDER',
  'NO_ES_LIDER',
  'DESTINO_INVALIDO',
  'ENTREGA_CERRADA',
  'ARCHIVO_INVALIDO',
  'ARCHIVO_NO_ENCONTRADO',
  'RUTA_INVALIDA',
];

/** Los errores de negocio de las funciones de Postgres llegan como texto en el mensaje. */
function codigoDe(mensaje: string): ErrorEntrega | null {
  return CODIGOS.find((c) => mensaje.includes(c)) ?? null;
}

/** Todo lo que toca permisos pasa por funciones de Postgres y por las políticas del bucket. */
export class SupabaseEntregaRepository implements EntregaRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async equipo(eventoId: string): Promise<MiembroEquipo[]> {
    const { data, error } = await this.db.rpc('mi_equipo_entrega', { p_evento: eventoId });
    if (error) {
      if (codigoDe(error.message) === 'NO_AUTORIZADO') return [];
      throw new Error(error.message);
    }
    return data.map((f) => ({
      id: f.participante_id,
      grupoId: f.grupo_id,
      nombre: f.nombre,
      soyYo: f.soy_yo,
      esLider: f.es_lider ?? false,
      vinculado: f.vinculado,
    }));
  }

  async versiones(eventoId: string): Promise<VersionEntrega[]> {
    const { data, error } = await this.db.rpc('mis_entregas', { p_evento: eventoId });
    if (error) {
      if (codigoDe(error.message) === 'NO_AUTORIZADO') return [];
      throw new Error(error.message);
    }
    return data.map((f) => ({
      id: f.id,
      nombreOriginal: f.nombre_original,
      tamanoBytes: f.tamano_bytes,
      vigente: f.vigente,
      creadoEn: new Date(f.creado_en),
      subidoPor: f.subido_por_nombre,
    }));
  }

  async listarAdmin(eventoId: string): Promise<FilaEntregaAdmin[]> {
    const { data, error } = await this.db.rpc('listar_entregas_admin', { p_evento: eventoId });
    if (error) throw new Error(error.message);
    return data.map((f) => ({
      grupo: f.grupo,
      liderNombre: f.lider_nombre,
      entrega:
        f.entrega_id && f.nombre_original && f.tamano_bytes !== null && f.subido_en
          ? {
              id: f.entrega_id,
              nombreOriginal: f.nombre_original,
              tamanoBytes: f.tamano_bytes,
              subidoPor: f.subido_por_nombre,
              subidoEn: new Date(f.subido_en),
            }
          : null,
    }));
  }

  async anterioresAdmin(eventoId: string): Promise<VersionAnterior[]> {
    // Sin función nueva: RLS ya deja leer estas tres tablas al admin del evento (y a nadie más).
    const [versiones, grupos, participantes] = await Promise.all([
      this.db
        .from('entregas_grupo')
        .select('id, grupo_id, subido_por, nombre_original, creado_en')
        .eq('evento_id', eventoId)
        .eq('vigente', false)
        .order('creado_en', { ascending: false }),
      this.db.from('grupos').select('id, numero').eq('evento_id', eventoId),
      this.db.from('participantes').select('id, nombre').eq('evento_id', eventoId),
    ]);
    const error = versiones.error ?? grupos.error ?? participantes.error;
    if (error) throw new Error(error.message);

    const numeros = new Map(grupos.data?.map((g) => [g.id, g.numero]));
    const nombres = new Map(participantes.data?.map((p) => [p.id, p.nombre]));
    return (versiones.data ?? []).map((v) => ({
      id: v.id,
      grupo: numeros.get(v.grupo_id) ?? 0,
      nombreOriginal: v.nombre_original,
      subidoPor: v.subido_por ? (nombres.get(v.subido_por) ?? null) : null,
      subidoEn: new Date(v.creado_en),
    }));
  }

  async reclamarLiderazgo(eventoId: string): Promise<Result<void, ErrorEntrega>> {
    const { error } = await this.db.rpc('reclamar_liderazgo', { p_evento: eventoId });
    return this.resultado(error);
  }

  async cederLiderazgo(eventoId: string, nuevoId: string): Promise<Result<void, ErrorEntrega>> {
    const { error } = await this.db.rpc('ceder_liderazgo', {
      p_evento: eventoId,
      p_nuevo: nuevoId,
    });
    return this.resultado(error);
  }

  async crearPermisoSubida(ruta: string): Promise<Result<{ token: string }, ErrorEntrega>> {
    // Las políticas del bucket exigen ser líder del grupo de la carpeta y entrega abierta.
    const { data, error } = await this.db.storage.from(BUCKET).createSignedUploadUrl(ruta);
    if (error || !data) return err('NO_AUTORIZADO');
    return ok({ token: data.token });
  }

  async leerArchivo(ruta: string): Promise<Uint8Array | null> {
    const { data, error } = await this.db.storage.from(BUCKET).download(ruta);
    if (error || !data) return null;
    return new Uint8Array(await data.arrayBuffer());
  }

  async registrar(
    eventoId: string,
    ruta: string,
    nombreOriginal: string,
  ): Promise<Result<string | null, ErrorEntrega>> {
    const { data, error } = await this.db.rpc('registrar_entrega', {
      p_evento: eventoId,
      p_ruta: ruta,
      p_nombre_original: nombreOriginal,
    });
    if (error) {
      const codigo = codigoDe(error.message);
      if (codigo) return err(codigo);
      throw new Error(error.message);
    }
    return ok(data);
  }

  async borrarArchivo(ruta: string): Promise<void> {
    // Mejor esfuerzo: si la política no lo permite, el archivo queda sin romper el flujo.
    await this.db.storage.from(BUCKET).remove([ruta]);
  }

  async urlDescarga(entregaId: string): Promise<string | null> {
    // RLS: solo ve la fila quien es del grupo o admin del evento.
    const { data: fila } = await this.db
      .from('entregas_grupo')
      .select('storage_path, evento_id, grupo_id')
      .eq('id', entregaId)
      .maybeSingle();
    if (!fila?.storage_path) return null;

    const [{ data: grupo }, { data: evento }] = await Promise.all([
      this.db.from('grupos').select('numero').eq('id', fila.grupo_id).maybeSingle(),
      this.db.from('eventos').select('nombre').eq('id', fila.evento_id).maybeSingle(),
    ]);
    const nombre = nombreArchivoEntrega(grupo?.numero ?? 0, evento?.nombre ?? '');

    const { data, error } = await this.db.storage
      .from(BUCKET)
      .createSignedUrl(fila.storage_path, SEGUNDOS_DESCARGA, { download: nombre });
    return error || !data ? null : data.signedUrl;
  }

  /** Borra los archivos del evento (se llama antes de eliminarlo; la cascada borra solo las filas). */
  async borrarArchivosDelEvento(eventoId: string): Promise<void> {
    const { data, error } = await this.db
      .from('entregas_grupo')
      .select('storage_path')
      .eq('evento_id', eventoId)
      .not('storage_path', 'is', null);
    if (error) throw new Error(error.message);
    const rutas = data.flatMap((f) => (f.storage_path ? [f.storage_path] : []));
    if (rutas.length === 0) return;
    const { error: errorBorrado } = await this.db.storage.from(BUCKET).remove(rutas);
    if (errorBorrado) throw new Error(errorBorrado.message);
  }

  private resultado(error: { message: string } | null): Result<void, ErrorEntrega> {
    if (!error) return ok(undefined);
    const codigo = codigoDe(error.message);
    if (codigo) return err(codigo);
    throw new Error(error.message);
  }
}
