import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { obtenerMiInscripcion } from '@/modules/participantes/infrastructure/consultas';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';
import { env } from '@/shared/config/env';
import { EstadoVacio } from '@/shared/ui/estado-vacio';
import { FormularioCarnet } from './formulario-carnet';

export const metadata: Metadata = { title: 'Verifica tu carnet' };

export default function PaginaRegistro() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-headline font-extrabold">Verifica tu carnet</h1>
        <p className="text-ink-muted">
          Ingresa tu número de carnet universitario de 8 dígitos para vincularte a tu grupo.
        </p>
      </div>
      <Suspense fallback={<p className="text-ink-muted">Cargando…</p>}>
        <Contenido />
      </Suspense>
    </>
  );
}

async function Contenido() {
  const usuario = await requerirSesion();
  const { db, eventos } = await obtenerContenedor();

  // Si ya está vinculado, no tiene nada que hacer aquí.
  if (await obtenerMiInscripcion(db, usuario.id)) redirect('/');

  const abiertos = await eventos.listarAbiertosParaVincular();
  const evento = abiertos[0];
  if (!evento) {
    return (
      <EstadoVacio
        titulo="No tienes un evento activo"
        texto="Si participas en el reclutamiento, usa el enlace que te envió el equipo de LoveRoots."
        conCerrarSesion
      />
    );
  }
  // Supuesto: un solo proceso abierto a la vez. Si hubiera varios, se agrega un selector.
  return (
    <FormularioCarnet
      eventoId={evento.id}
      eventoNombre={evento.nombre}
      correoContacto={env.NEXT_PUBLIC_CORREO_CONTACTO}
    />
  );
}
