import {
  entregaAbierta,
  formatearTamano,
  nombreArchivoEntrega,
} from '@/modules/entregas/domain/entrega';
import type { MiInscripcion } from '@/modules/participantes/infrastructure/consultas';
import { obtenerContenedor } from '@/server/contenedor';
import { formatearFechaLimite } from '@/shared/lib/fechas';
import { Alerta } from '@/shared/ui/alerta';
import { DialogoConfirmacion } from '@/shared/ui/dialogo-confirmacion';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { cederLiderazgo, reclamarLiderazgo } from './acciones';
import { AccionLider } from './accion-lider';
import { SubirPdf } from './subir-pdf';

/**
 * Tarjeta "Entrega del grupo" (NUEVO-09) del inicio del participante, mientras el evento está en
 * Registro. El líder sube o reemplaza el PDF; el resto del grupo lo ve y lo descarga, sin editar.
 */
export async function TarjetaEntrega({
  inscripcion,
  ahora,
}: {
  inscripcion: MiInscripcion;
  ahora: Date;
}) {
  const { entregas } = await obtenerContenedor();
  const [equipo, versiones] = await Promise.all([
    entregas.equipo(inscripcion.eventoId),
    entregas.versiones(inscripcion.eventoId),
  ]);
  const yo = equipo.find((m) => m.soyYo);
  const lider = equipo.find((m) => m.esLider);
  const vigente = versiones.find((v) => v.vigente);
  const anteriores = versiones.filter((v) => !v.vigente);
  const abierta = entregaAbierta(
    { fase: inscripcion.fase, fechaLimitePdf: inscripcion.fechaLimitePdf },
    ahora,
  );
  const candidatos = equipo.filter((m) => m.vinculado && !m.soyYo);

  return (
    <Tarjeta className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-title font-bold">Entrega del grupo</h2>
          <p className="text-ink-muted text-sm">Grupo {inscripcion.grupo}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${vigente ? 'bg-success-container' : 'bg-warning-container'}`}
        >
          {vigente ? '✓ Entregado' : 'Pendiente'}
        </span>
      </div>

      {inscripcion.fechaLimitePdf && (
        <p className="text-sm">
          {abierta ? 'Fecha límite' : 'La entrega cerró el'}:{' '}
          <strong>{formatearFechaLimite(inscripcion.fechaLimitePdf)}</strong>
        </p>
      )}

      {lider ? (
        <p className="text-sm">
          <span className="bg-accent-container rounded-full px-2 py-0.5 text-xs font-bold">
            Líder
          </span>{' '}
          {lider.soyYo ? 'Tú eres la persona líder de este grupo.' : lider.nombre}
        </p>
      ) : (
        <Alerta tono="aviso">Tu grupo aún no tiene líder.</Alerta>
      )}

      {vigente && (
        <div className="border-outline flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <div className="flex min-w-0 flex-col">
            {/* El nombre estándar lo pone la app, sin importar cómo se llamaba el archivo subido. */}
            <span className="font-bold break-words">
              {nombreArchivoEntrega(inscripcion.grupo, inscripcion.eventoNombre)}
            </span>
            <span className="text-ink-muted text-sm">
              {formatearTamano(vigente.tamanoBytes)} · Subido por{' '}
              {vigente.subidoPor ?? 'alguien del grupo'}, {formatearFechaLimite(vigente.creadoEn)}
            </span>
          </div>
          <a
            href={`/api/entregas/${vigente.id}`}
            className="border-campo inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-bold"
          >
            Descargar
          </a>
        </div>
      )}

      {abierta && yo?.esLider && (
        <SubirPdf
          eventoId={inscripcion.eventoId}
          grupo={inscripcion.grupo}
          eventoNombre={inscripcion.eventoNombre}
          reemplazar={Boolean(vigente)}
        />
      )}
      {abierta && yo && !yo.esLider && lider && (
        <p className="text-ink-muted text-sm">Solo el líder ({lider.nombre}) puede subir el PDF.</p>
      )}
      {!abierta && !vigente && (
        <p className="text-ink-muted text-sm">
          La entrega ya cerró y tu grupo no subió ningún PDF.
        </p>
      )}

      {inscripcion.fase === 'registro' && yo && (
        <div className="flex flex-wrap gap-2">
          {!lider && (
            <DialogoConfirmacion
              textoDisparador="Quiero ser líder"
              varianteDisparador="acento"
              titulo="¿Quieres ser la persona líder del grupo?"
              descripcion="Solo el líder puede subir el PDF del grupo. Si alguien más ya lo pidió, no podrás. Después puedes cederlo a otra persona de tu grupo."
            >
              <AccionLider
                accion={reclamarLiderazgo}
                eventoId={inscripcion.eventoId}
                texto="Sí, quiero ser líder"
              />
            </DialogoConfirmacion>
          )}
          {yo.esLider && candidatos.length > 0 && (
            <DialogoConfirmacion
              textoDisparador="Ceder el liderazgo"
              titulo="Ceder el liderazgo"
              descripcion="La otra persona será la líder de inmediato y tú ya no podrás subir ni reemplazar el PDF. Solo aparecen quienes ya entraron con su cuenta."
            >
              <AccionLider
                accion={cederLiderazgo}
                eventoId={inscripcion.eventoId}
                texto="Ceder el liderazgo"
              >
                <label htmlFor="nuevo-lider" className="text-sm font-bold">
                  ¿A quién se lo cedes?
                </label>
                <select
                  id="nuevo-lider"
                  name="nuevoId"
                  required
                  defaultValue=""
                  className="border-campo bg-surface min-h-11 rounded-lg border px-4"
                >
                  <option value="" disabled>
                    Elige a una persona
                  </option>
                  {candidatos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </AccionLider>
            </DialogoConfirmacion>
          )}
        </div>
      )}

      {anteriores.length > 0 && (
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer py-2 font-bold">
            Historial ({anteriores.length})
          </summary>
          <ul className="flex flex-col gap-1 pl-4">
            {anteriores.map((v) => (
              <li key={v.id} className="text-ink-muted">
                {v.nombreOriginal} · {v.subidoPor ?? 'alguien del grupo'},{' '}
                {formatearFechaLimite(v.creadoEn)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Tarjeta>
  );
}
