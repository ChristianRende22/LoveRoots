import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { EventosPorCerrarRepository } from '../domain/correo';

/**
 * La RPC reclamar_eventos_por_cerrar marca y devuelve los eventos en una sola sentencia SQL.
 * Solo la ejecuta service_role (la secret key); con una sesión de persona falla por permisos.
 */
export class SupabaseEventosPorCerrarRepository implements EventosPorCerrarRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async reclamar(): Promise<string[]> {
    const { data, error } = await this.db.rpc('reclamar_eventos_por_cerrar');
    if (error) throw new Error(`No se pudieron reclamar los eventos por cerrar: ${error.message}`);
    return data;
  }
}
