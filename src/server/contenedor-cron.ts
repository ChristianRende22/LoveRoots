import 'server-only';
import { SupabaseEventoRepository } from '@/modules/eventos/infrastructure/supabase-evento-repository';
import { SupabaseHistorialRepository } from '@/modules/historial/infrastructure/supabase-historial-repository';
import { AvisarRegistrosTardios } from '@/modules/notificaciones/application/avisar-registros-tardios';
import { RecordarCierre24h } from '@/modules/notificaciones/application/enviar-avisos';
import { RecordarCierresProximos } from '@/modules/notificaciones/application/recordar-cierres-proximos';
import { crearEnviadorCorreo } from '@/modules/notificaciones/infrastructure/fabrica-enviador';
import { SupabaseAvisosRegistroTardioRepository } from '@/modules/notificaciones/infrastructure/supabase-avisos-registro-tardio-repository';
import { SupabaseDestinatariosRepository } from '@/modules/notificaciones/infrastructure/supabase-destinatarios-repository';
import { SupabaseEventosPorCerrarRepository } from '@/modules/notificaciones/infrastructure/supabase-eventos-por-cerrar-repository';
import { env } from '@/shared/config/env';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { crearClienteSecreto } from '@/shared/lib/supabase/secreto';

/**
 * Composition Root del cron. Aparte de `contenedor.ts` a propósito: aquel arma todo con la
 * sesión de una persona (bajo RLS); este arma lo mínimo con la secret key, que salta RLS.
 * Mantenerlos separados evita que un caso de uso de la app use la secret key por accidente.
 *
 * Devuelve las dos tareas de avisos que corren juntas en una sola llamada del cron (el plan
 * gratis de Vercel solo da 2 crons, así que se comparte uno).
 */
export function crearTareasDeAvisos() {
  const db = crearClienteSecreto();
  const eventos = new SupabaseEventoRepository(db);
  const destinatarios = new SupabaseDestinatariosRepository(db, 'destinatarios_de_evento');
  const historial = new SupabaseHistorialRepository(db);
  const enviador = crearEnviadorCorreo();
  const avisos = { urlApp: env.NEXT_PUBLIC_SITE_URL, formatearFecha: formatearFechaLimite };

  return {
    /** Momento 3: recordatorio antes del cierre. */
    recordarCierres: new RecordarCierresProximos(
      new SupabaseEventosPorCerrarRepository(db),
      new RecordarCierre24h(eventos, destinatarios, enviador, historial, avisos),
    ),
    /** Momento 2: compañeros nuevos en un grupo que ya había completado. */
    avisarRegistrosTardios: new AvisarRegistrosTardios(
      new SupabaseAvisosRegistroTardioRepository(db),
      eventos,
      enviador,
      historial,
      avisos,
    ),
  };
}
