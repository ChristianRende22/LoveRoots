import 'server-only';
import type { ClienteSupabase } from '@/shared/lib/supabase/server';
import type { EntradaHistorial, HistorialRepository } from '../domain/historial-repository';

export class SupabaseHistorialRepository implements HistorialRepository {
  constructor(private readonly db: ClienteSupabase) {}

  async registrar(entrada: EntradaHistorial): Promise<void> {
    // actor_id lo pone la base con auth.uid(); la política RLS exige que sea el usuario actual.
    const { error } = await this.db.from('historial_acciones').insert({
      accion: entrada.accion,
      evento_id: entrada.eventoId,
      detalle: entrada.detalle,
    });
    if (error) throw new Error(`No se pudo registrar en el historial: ${error.message}`);
  }
}
