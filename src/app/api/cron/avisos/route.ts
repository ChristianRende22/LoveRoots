import type { NextRequest } from 'next/server';
import { cabeceraCronValida } from '@/server/autorizacion-cron';
import { crearTareasDeAvisos } from '@/server/contenedor-cron';
import { leerEnvServidor } from '@/shared/config/env-servidor';

/** Corre una tarea sin que su fallo detenga a la otra: devuelve su resumen o el error. */
async function correr<T>(tarea: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await tarea();
  } catch (e) {
    console.error('Tarea del cron falló:', e);
    return { error: e instanceof Error ? e.message : 'ERROR_DESCONOCIDO' };
  }
}

/**
 * Avisos automáticos de NUEVO-07. Lo llama el cron de Vercel (vercel.json) una vez al día, con
 * `Authorization: Bearer <CRON_SECRET>`. Nadie más puede ejecutarlo. Hace dos cosas:
 *  - Momento 3: recordatorio a quien le faltan evaluaciones cuando el cierre está cerca.
 *  - Momento 2: aviso agrupado cuando llegaron compañeros nuevos a un grupo que ya había completado.
 */
export async function GET(req: NextRequest) {
  // Leer la cabecera primero: marca la ruta como dinámica (depende del request).
  const cabecera = req.headers.get('authorization');

  let secretos;
  try {
    secretos = leerEnvServidor();
  } catch {
    // Falla cerrado: sin CRON_SECRET (o sin la secret key) no se ejecuta nada.
    return Response.json({ error: 'CRON_NO_CONFIGURADO' }, { status: 500 });
  }
  if (!cabeceraCronValida(cabecera, secretos.CRON_SECRET)) {
    return Response.json({ error: 'NO_AUTORIZADO' }, { status: 401 });
  }

  const tareas = crearTareasDeAvisos();
  const cierres = await correr(() => tareas.recordarCierres.ejecutar());
  const registrosTardios = await correr(() => tareas.avisarRegistrosTardios.ejecutar());

  // Si alguna tarea falló, 500: así Vercel lo marca en rojo en sus registros del cron.
  const fallo = 'error' in cierres || 'error' in registrosTardios;
  return Response.json(
    { cierres, registrosTardios },
    { status: fallo ? 500 : 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
