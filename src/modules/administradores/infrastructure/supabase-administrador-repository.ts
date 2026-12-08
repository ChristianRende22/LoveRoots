import 'server-only';
import { err, ok, type Result } from '@/shared/domain/result';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type {
  Administrador,
  AdministradorRepository,
  ErrorAgregarRepo,
  ErrorCambiarRolRepo,
} from '../domain/administrador';

interface FilaAdmin {
  id: string;
  user_id: string | null;
  nombre: string | null;
  correo: string;
  carnet: string;
  es_dueno: boolean;
  creado_en: string;
}
const COLUMNAS = 'id, user_id, nombre, correo, carnet, es_dueno, creado_en';

function aAdministrador(f: FilaAdmin): Administrador {
  return {
    id: f.id,
    nombre: f.nombre,
    correo: f.correo,
    carnet: f.carnet,
    esDueno: f.es_dueno,
    agregadoEn: new Date(f.creado_en),
    vinculado: f.user_id !== null,
  };
}

/**
 * Repository + Data Mapper. Insertar y borrar solo lo permiten las políticas admin_insert/admin_delete
 * (dueños). El rol de dueño solo cambia por la RPC cambiar_rol_dueno.
 */
export class SupabaseAdministradorRepository implements AdministradorRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async listar(): Promise<Administrador[]> {
    const { data, error } = await this.db
      .from('administradores')
      .select(COLUMNAS)
      .order('es_dueno', { ascending: false })
      .order('creado_en')
      .returns<FilaAdmin[]>();
    if (error) throw new Error(error.message);
    return data.map(aAdministrador);
  }

  async obtener(id: string): Promise<Administrador | null> {
    const { data, error } = await this.db
      .from('administradores')
      .select(COLUMNAS)
      .eq('id', id)
      .maybeSingle<FilaAdmin>();
    if (error) throw new Error(error.message);
    return data ? aAdministrador(data) : null;
  }

  async agregar(datos: {
    correo: string;
    carnet: string;
  }): Promise<Result<Administrador, ErrorAgregarRepo>> {
    const { data, error } = await this.db
      .from('administradores')
      .insert(datos)
      .select(COLUMNAS)
      .single<FilaAdmin>();
    if (error) {
      // 23505 = unique_violation. El nombre del constraint dice qué columna chocó.
      if (error.code === '23505') {
        return err(error.message.includes('carnet') ? 'CARNET_DUPLICADO' : 'CORREO_DUPLICADO');
      }
      throw new Error(error.message);
    }
    return ok(aAdministrador(data));
  }

  async quitar(id: string): Promise<void> {
    const { data, error } = await this.db
      .from('administradores')
      .delete()
      .eq('id', id)
      .select('id');
    if (error) throw new Error(error.message);
    if (data.length === 0) throw new Error('No se pudo quitar el acceso (¿sin permiso?).');
  }

  /** RPC cambiar_rol_dueno: valida que quien llama sea dueño y que no queden cero dueños. */
  async cambiarRolDueno(id: string, esDueno: boolean): Promise<Result<void, ErrorCambiarRolRepo>> {
    const { error } = await this.db.rpc('cambiar_rol_dueno', { p_id: id, p_es_dueno: esDueno });
    if (error) {
      if (error.message.includes('ULTIMO_DUENO')) return err('ULTIMO_DUENO');
      throw new Error(error.message);
    }
    return ok(undefined);
  }
}
