'use server';

import { redirect } from 'next/navigation';
import {
  aceptarAvisoPrivacidad,
  obtenerMiInscripcion,
} from '@/modules/participantes/infrastructure/consultas';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';

export async function aceptarAviso(datos: FormData) {
  const usuario = await requerirSesion();
  // El checkbox es "required" en el HTML, pero se revisa aquí porque el HTML se puede saltar.
  if (datos.get('acepto') !== 'si') redirect('/privacidad');

  const { db } = await obtenerContenedor();
  const inscripcion = await obtenerMiInscripcion(db, usuario.id);
  if (!inscripcion) redirect('/registro');

  await aceptarAvisoPrivacidad(db, inscripcion.eventoId);
  redirect('/inicio');
}
