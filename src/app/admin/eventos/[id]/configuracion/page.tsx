import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { obtenerContenedor, obtenerUsuarioActual } from '@/server/contenedor';
import { aInputLocal } from '@/shared/lib/fechas';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { FormularioEvento } from '../../formulario-evento';
import { EliminarEvento } from '../eliminar-evento';

export const metadata: Metadata = { title: 'Configuración del evento' };

type Props = { params: Promise<{ id: string }> };

export default function PaginaConfiguracion({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando…</p>}>
      <Configuracion params={params} />
    </Suspense>
  );
}

async function Configuracion({ params }: Props) {
  const { id } = await params;
  const [{ eventos }, usuario] = await Promise.all([obtenerContenedor(), obtenerUsuarioActual()]);
  const evento = await eventos.obtener(id);
  if (!evento) notFound();

  return (
    <>
      <Tarjeta className="flex flex-col gap-4">
        <h2 className="text-title font-bold">Editar evento</h2>
        <FormularioEvento
          evento={{
            id: evento.id,
            nombre: evento.nombre,
            descripcion: evento.descripcion ?? '',
            fechaLimite: aInputLocal(evento.fechaLimite),
            fechaLimitePdf: aInputLocal(evento.fechaLimitePdf),
          }}
        />
      </Tarjeta>
      {usuario?.rol === 'dueno' && (
        <Tarjeta className="flex flex-col gap-3">
          <h2 className="text-title font-bold">
            Eliminar evento <span className="text-ink-muted text-sm font-bold">(solo dueño)</span>
          </h2>
          <p className="text-ink-muted text-sm">
            Elimina permanentemente este evento, su lista de participantes y todas las evaluaciones
            registradas.
          </p>
          <div>
            <EliminarEvento eventoId={evento.id} nombre={evento.nombre} />
          </div>
        </Tarjeta>
      )}
    </>
  );
}
