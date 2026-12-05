import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { esAdministrador } from '@/modules/acceso/domain/usuario';
import { obtenerMiInscripcion } from '@/modules/participantes/infrastructure/consultas';
import { obtenerContenedor, obtenerUsuarioActual } from '@/server/contenedor';

/**
 * "/" no muestra nada propio: decide a dónde va cada quien.
 *   admin o dueño        -> /admin
 *   sin carnet vinculado -> /registro
 *   sin aceptar aviso    -> /privacidad
 *   listo                -> /inicio
 */
export default function PaginaRaiz() {
  return (
    <Suspense fallback={<p className="text-ink-muted p-8 text-center">Cargando…</p>}>
      <Redirigir />
    </Suspense>
  );
}

async function Redirigir(): Promise<never> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) redirect('/login');
  if (esAdministrador(usuario)) redirect('/admin');

  const { db } = await obtenerContenedor();
  const inscripcion = await obtenerMiInscripcion(db, usuario.id);
  if (!inscripcion) redirect('/registro');
  redirect(inscripcion.avisoAceptado ? '/inicio' : '/privacidad');
}
