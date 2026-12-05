import { Suspense } from 'react';
import { obtenerUsuarioActual } from '@/server/contenedor';
import { Encabezado } from '@/shared/ui/encabezado';

/**
 * Layout del participante: header + columna centrada de 640px máximo (design system).
 * Con Cache Components, lo que lee la sesión va dentro de <Suspense>: el resto de la
 * página se sirve al instante y el nombre del usuario llega en streaming.
 */
export default function LayoutParticipante({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="border-outline h-16 border-b" />}>
        <EncabezadoConUsuario />
      </Suspense>
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-6 px-4 py-8 sm:px-6">
        {children}
      </main>
    </>
  );
}

async function EncabezadoConUsuario() {
  const usuario = await obtenerUsuarioActual();
  return <Encabezado nombre={usuario?.nombre ?? ''} etiqueta="Cuenta" />;
}
