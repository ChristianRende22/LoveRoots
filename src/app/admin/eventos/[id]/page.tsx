import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { estadoDeFase } from '@/modules/eventos/domain/fase';
import { gruposDeTamanoRaro } from '@/modules/participantes/domain/tamano-grupos';
import { obtenerContenedor, obtenerUsuarioActual } from '@/server/contenedor';
import { Alerta } from '@/shared/ui/alerta';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { TablaParticipantes } from './tabla-participantes';

export const metadata: Metadata = { title: 'Participantes del evento' };

type Props = { params: Promise<{ id: string }> };

export default function PaginaParticipantes({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando participantes…</p>}>
      <Participantes params={params} />
    </Suspense>
  );
}

async function Participantes({ params }: Props) {
  const { id } = await params;
  const [{ eventos, gestion }, usuario] = await Promise.all([
    obtenerContenedor(),
    obtenerUsuarioActual(),
  ]);
  const evento = await eventos.obtener(id);
  if (!evento) notFound();
  const fase = estadoDeFase(evento.fase);
  const lista = await gestion.listar(id);
  // RF-22: misma regla que el importador, para ver también los grupos raros ya guardados.
  const gruposRaros = gruposDeTamanoRaro(lista.map((p) => p.grupo));
  // NUEVO-09: grupos donde nadie es líder (nadie puede subir el PDF).
  const gruposConLider = new Set(lista.filter((p) => p.esLider).map((p) => p.grupo));
  const gruposSinLider = [...new Set(lista.map((p) => p.grupo))]
    .filter((g) => !gruposConLider.has(g))
    .sort((a, b) => a - b);

  return (
    <Tarjeta className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-title font-bold">Participantes ({lista.length})</h2>
        {fase.permiteImportar && (
          <Link
            href={`/admin/eventos/${evento.id}/importar`}
            className="border-campo inline-flex min-h-11 items-center rounded-lg border px-5 text-sm font-bold"
          >
            {lista.length === 0 ? 'Importar participantes' : 'Re-importar lista'}
          </Link>
        )}
      </div>
      {gruposRaros.map((a) => (
        <Alerta key={a.grupo} tono="aviso">
          El grupo {a.grupo} tiene {a.integrantes} {a.integrantes === 1 ? 'persona' : 'personas'} y
          la mayoría tiene {a.tamanoTipico}. Revisa si es correcto.
        </Alerta>
      ))}
      {gruposSinLider.length > 0 && evento.fechaLimitePdf && (
        <Alerta tono="aviso" titulo={`${gruposSinLider.length} sin líder`}>
          Sin líder nadie puede subir el PDF: {gruposSinLider.map((g) => `Grupo ${g}`).join(', ')}.
          Cada grupo puede elegirlo desde su inicio, o márcalo tú con “Marcar como líder”.
        </Alerta>
      )}
      {lista.length === 0 ? (
        <p className="text-ink-muted">
          Aún no hay participantes. Importa el Excel o CSV con carnet, nombre y grupo.
        </p>
      ) : (
        <TablaParticipantes
          eventoId={evento.id}
          lista={lista}
          editable={evento.fase !== 'cerrado'}
          esDueno={usuario?.rol === 'dueno'}
        />
      )}
    </Tarjeta>
  );
}
