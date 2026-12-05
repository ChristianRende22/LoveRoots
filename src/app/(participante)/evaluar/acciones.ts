'use server';

import { redirect } from 'next/navigation';
import { CRITERIOS } from '@/modules/evaluaciones/domain/criterios';
import { MENSAJES_ENVIO, mensajeCampo } from '@/modules/evaluaciones/ui/mensajes';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';

export type EstadoEvaluacion = {
  error?: string;
  /** Errores por campo (clave del criterio, "fortalezas" o "mejoras"). */
  campos?: Record<string, string>;
};

function leerNota(valor: FormDataEntryValue | null): number | null {
  const n = Number(valor);
  return valor === null || valor === '' || !Number.isFinite(n) ? null : n;
}

/**
 * Envío definitivo. El evaluador NO viaja en el formulario: la base lo saca de la sesión
 * (auth.uid()), así nadie puede evaluar "a nombre de" otro cambiando un campo oculto.
 */
export async function enviarEvaluacion(
  _previo: EstadoEvaluacion,
  datos: FormData,
): Promise<EstadoEvaluacion> {
  await requerirSesion();
  const eventoId = String(datos.get('eventoId') ?? '');
  const evaluadoId = String(datos.get('evaluadoId') ?? '');
  const notas = Object.fromEntries(CRITERIOS.map((c) => [c.clave, leerNota(datos.get(c.clave))]));

  const { enviarEvaluacion } = await obtenerContenedor();
  const r = await enviarEvaluacion.ejecutar(eventoId, evaluadoId, {
    notas,
    fortalezas: String(datos.get('fortalezas') ?? ''),
    mejoras: String(datos.get('mejoras') ?? ''),
  });
  if (!r.ok) {
    if (r.error.tipo === 'CAMPOS') {
      return {
        error: 'Revisa los campos marcados.',
        campos: Object.fromEntries(r.error.errores.map((e) => [e.campo, mensajeCampo(e)])),
      };
    }
    // Si ya estaba enviada, igual se manda a la confirmación: el resultado para la persona es el mismo.
    if (r.error.error !== 'YA_ENVIADA') return { error: MENSAJES_ENVIO[r.error.error] };
  }
  redirect(`/evaluar/${evaluadoId}/enviada`);
}
