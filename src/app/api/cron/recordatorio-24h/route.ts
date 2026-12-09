import type { NextRequest } from 'next/server';
import { cabeceraCronValida } from '@/server/autorizacion-cron';
import { crearRecordarCierresProximos } from '@/server/contenedor-cron';
import { leerEnvServidor } from '@/shared/config/env-servidor';

/**
 * NUEVO-07, momento 3: recordatorio antes del cierre. Lo llama el cron de Vercel (vercel.json)
 * una vez al día, con `Authorization: Bearer <CRON_SECRET>`. Nadie más puede ejecutarlo.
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

  const resumen = await crearRecordarCierresProximos().ejecutar();
  return Response.json(resumen, { headers: { 'Cache-Control': 'no-store' } });
}
