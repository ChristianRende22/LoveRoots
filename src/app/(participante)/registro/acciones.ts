'use server';

import { redirect } from 'next/navigation';
import type { ErrorVinculacion } from '@/modules/participantes/application/vincular-cuenta';
import { MENSAJES_VINCULACION } from '@/modules/participantes/ui/mensajes';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';

export type EstadoRegistro =
  | { paso: 'carnet'; error?: string; carnet?: string; pedirContacto?: boolean }
  | { paso: 'confirmar'; carnet: string; nombre: string; grupo: number };

/** Errores que la persona no puede arreglar sola: se le muestra el correo del equipo (diseño v2). */
const NECESITAN_CONTACTO: readonly ErrorVinculacion[] = [
  'CARNET_NO_ENCONTRADO',
  'CARNET_YA_VINCULADO',
  'CUENTA_YA_VINCULADA',
];

function estadoDeError(carnet: string, error: ErrorVinculacion): EstadoRegistro {
  return {
    paso: 'carnet',
    carnet,
    error: MENSAJES_VINCULACION[error],
    pedirContacto: NECESITAN_CONTACTO.includes(error),
  };
}

/** Paso 1: muestra "¿Eres Ana López, Grupo 4?". No guarda nada. */
export async function buscarCarnet(
  _previo: EstadoRegistro,
  datos: FormData,
): Promise<EstadoRegistro> {
  await requerirSesion(); // un server action es un endpoint público: se valida la sesión SIEMPRE
  const { previsualizarCarnet } = await obtenerContenedor();
  const eventoId = String(datos.get('eventoId') ?? '');
  const carnet = String(datos.get('carnet') ?? '');

  const r = await previsualizarCarnet.ejecutar(eventoId, carnet);
  if (!r.ok) return estadoDeError(carnet, r.error);
  return { paso: 'confirmar', carnet: carnet.trim(), nombre: r.value.nombre, grupo: r.value.grupo };
}

/** Paso 2: "Sí, soy yo". Vincula la cuenta y sigue al aviso de privacidad. */
export async function confirmarCarnet(
  _previo: EstadoRegistro,
  datos: FormData,
): Promise<EstadoRegistro> {
  await requerirSesion();
  const { vincularCuenta } = await obtenerContenedor();
  const eventoId = String(datos.get('eventoId') ?? '');
  const carnet = String(datos.get('carnet') ?? '');

  const r = await vincularCuenta.ejecutar(eventoId, carnet);
  if (!r.ok) return estadoDeError(carnet, r.error);
  redirect('/privacidad');
}
