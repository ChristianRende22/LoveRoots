import 'server-only';
import { cache } from 'react';
import { leerUsuarioActual } from '@/modules/acceso/infrastructure/supabase-sesion';
import { CambiarFaseEvento } from '@/modules/eventos/application/cambiar-fase-evento';
import {
  AgregarAdministrador,
  CambiarRolDueno,
  QuitarAdministrador,
} from '@/modules/administradores/application/gestionar-administradores';
import { SupabaseAdministradorRepository } from '@/modules/administradores/infrastructure/supabase-administrador-repository';
import {
  CederLiderazgo,
  ConfirmarSubida,
  PrepararSubida,
  ReclamarLiderazgo,
} from '@/modules/entregas/application/gestionar-entrega';
import { SupabaseEntregaRepository } from '@/modules/entregas/infrastructure/supabase-entrega-repository';
import { EnviarEvaluacion } from '@/modules/evaluaciones/application/enviar-evaluacion';
import { SupabaseEvaluacionRepository } from '@/modules/evaluaciones/infrastructure/supabase-evaluacion-repository';
import { CrearEvento } from '@/modules/eventos/application/crear-evento';
import { EditarEvento } from '@/modules/eventos/application/editar-evento';
import { EliminarEvento } from '@/modules/eventos/application/eliminar-evento';
import { SupabaseEventoRepository } from '@/modules/eventos/infrastructure/supabase-evento-repository';
import { SupabaseHistorialRepository } from '@/modules/historial/infrastructure/supabase-historial-repository';
import {
  NotificarAperturaEvaluacion,
  RecordarPendientes,
} from '@/modules/notificaciones/application/enviar-avisos';
import { crearEnviadorCorreo } from '@/modules/notificaciones/infrastructure/fabrica-enviador';
import { SupabaseDestinatariosRepository } from '@/modules/notificaciones/infrastructure/supabase-destinatarios-repository';
import {
  AsignarLider,
  EliminarParticipante,
  GuardarParticipante,
} from '@/modules/participantes/application/gestionar-participantes';
import { ImportarParticipantes } from '@/modules/participantes/application/importar-participantes';
import {
  PrevisualizarCarnet,
  VincularCuenta,
} from '@/modules/participantes/application/vincular-cuenta';
import { SupabaseGestionParticipantes } from '@/modules/participantes/infrastructure/supabase-gestion-participantes';
import { SupabaseParticipanteRepository } from '@/modules/participantes/infrastructure/supabase-participante-repository';
import { env } from '@/shared/config/env';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { crearClienteServidor } from '@/shared/lib/supabase/server';

/**
 * Composition Root (raíz de composición).
 *
 * El ÚNICO lugar que sabe qué implementación concreta va con cada interfaz.
 * Las pantallas piden casos de uso ya armados y nunca hacen `new SupabaseAlgo()`.
 * Es Dependency Injection "a mano": para un proyecto de este tamaño no hace falta un framework de DI.
 *
 * `cache` de React: dentro de un mismo request se crea una sola vez (no se repite el cliente).
 */
export const obtenerContenedor = cache(async () => {
  const db = await crearClienteServidor();
  const eventos = new SupabaseEventoRepository(db);
  const participantes = new SupabaseParticipanteRepository(db);
  const historial = new SupabaseHistorialRepository(db);
  const admins = new SupabaseAdministradorRepository(db);
  const gestion = new SupabaseGestionParticipantes(db);
  const destinatarios = new SupabaseDestinatariosRepository(db);
  const entregas = new SupabaseEntregaRepository(db);
  // El enviador se crea solo cuando hace falta (no abrir conexión SMTP en cada request).
  const avisos = { urlApp: env.NEXT_PUBLIC_SITE_URL, formatearFecha: formatearFechaLimite };

  return {
    db,
    eventos,
    participantes,
    admins,
    gestion,
    historial,
    crearEvento: new CrearEvento(eventos, historial),
    enviarEvaluacion: new EnviarEvaluacion(new SupabaseEvaluacionRepository(db)),
    editarEvento: new EditarEvento(eventos, historial),
    eliminarEvento: new EliminarEvento(eventos, historial, entregas),
    cambiarFaseEvento: new CambiarFaseEvento(eventos, historial),
    agregarAdministrador: new AgregarAdministrador(admins, historial),
    quitarAdministrador: new QuitarAdministrador(admins, historial),
    cambiarRolDueno: new CambiarRolDueno(admins, historial),
    guardarParticipante: new GuardarParticipante(eventos, gestion, historial),
    eliminarParticipante: new EliminarParticipante(gestion, historial),
    asignarLider: new AsignarLider(gestion, historial),
    entregas,
    reclamarLiderazgo: new ReclamarLiderazgo(entregas),
    cederLiderazgo: new CederLiderazgo(entregas),
    prepararSubida: new PrepararSubida(eventos, entregas),
    confirmarSubida: new ConfirmarSubida(entregas),
    notificarApertura: () =>
      new NotificarAperturaEvaluacion(
        eventos,
        destinatarios,
        crearEnviadorCorreo(),
        historial,
        avisos,
      ),
    recordarPendientes: () =>
      new RecordarPendientes(eventos, destinatarios, crearEnviadorCorreo(), historial, avisos),
    previsualizarCarnet: new PrevisualizarCarnet(eventos, participantes),
    vincularCuenta: new VincularCuenta(eventos, participantes),
    importarParticipantes: new ImportarParticipantes(eventos, participantes, historial),
  };
});

/** Data Access Layer: usuario de la sesión con su rol, una vez por request. */
export const obtenerUsuarioActual = cache(async () => {
  const { db } = await obtenerContenedor();
  return leerUsuarioActual(db);
});
