import 'server-only';
import { SupabaseEventoRepository } from '@/modules/eventos/infrastructure/supabase-evento-repository';
import { SupabaseHistorialRepository } from '@/modules/historial/infrastructure/supabase-historial-repository';
import { RecordarCierre24h } from '@/modules/notificaciones/application/enviar-avisos';
import { RecordarCierresProximos } from '@/modules/notificaciones/application/recordar-cierres-proximos';
import { crearEnviadorCorreo } from '@/modules/notificaciones/infrastructure/fabrica-enviador';
import { SupabaseDestinatariosRepository } from '@/modules/notificaciones/infrastructure/supabase-destinatarios-repository';
import { SupabaseEventosPorCerrarRepository } from '@/modules/notificaciones/infrastructure/supabase-eventos-por-cerrar-repository';
import { env } from '@/shared/config/env';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { crearClienteSecreto } from '@/shared/lib/supabase/secreto';

/**
 * Composition Root del cron. Aparte de `contenedor.ts` a propósito: aquel arma todo con la
 * sesión de una persona (bajo RLS); este arma lo mínimo con la secret key, que salta RLS.
 * Mantenerlos separados evita que un caso de uso de la app use la secret key por accidente.
 */
export function crearRecordarCierresProximos() {
  const db = crearClienteSecreto();
  const eventos = new SupabaseEventoRepository(db);
  const destinatarios = new SupabaseDestinatariosRepository(db, 'destinatarios_de_evento');
  const historial = new SupabaseHistorialRepository(db);
  const avisos = { urlApp: env.NEXT_PUBLIC_SITE_URL, formatearFecha: formatearFechaLimite };

  return new RecordarCierresProximos(
    new SupabaseEventosPorCerrarRepository(db),
    new RecordarCierre24h(eventos, destinatarios, crearEnviadorCorreo(), historial, avisos),
  );
}
