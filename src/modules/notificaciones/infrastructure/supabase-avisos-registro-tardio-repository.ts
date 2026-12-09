import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { AvisoRegistroTardio, AvisosRegistroTardioRepository } from '../domain/correo';

/**
 * La RPC reclamar_avisos_registro_tardio vacía la cola y devuelve un renglón por persona, ya
 * agrupado y filtrado (solo eventos vigentes con evaluaciones pendientes). Solo la ejecuta
 * service_role (la secret key).
 */
export class SupabaseAvisosRegistroTardioRepository implements AvisosRegistroTardioRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async reclamar(): Promise<AvisoRegistroTardio[]> {
    const { data, error } = await this.db.rpc('reclamar_avisos_registro_tardio');
    if (error) throw new Error(`No se pudieron reclamar los avisos de registro: ${error.message}`);
    return data.map((f) => ({
      eventoId: f.evento_id,
      destinatario: {
        nombre: f.nombre,
        correo: f.correo,
        pendientes: f.pendientes,
        nuevos: f.nuevos,
      },
    }));
  }
}
