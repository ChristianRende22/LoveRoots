import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { estadoDeFase } from '@/modules/eventos/domain/fase';
import {
  listarCompaneros,
  obtenerMiInscripcion,
} from '@/modules/participantes/infrastructure/consultas';
import { pideEntrega } from '@/modules/entregas/domain/entrega';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirSesion } from '@/server/guardias';
import { aceptaEvaluaciones, cierraPronto } from '@/modules/eventos/domain/evento';
import { formatearFechaLimite, textoCierre } from '@/shared/lib/fechas';
import { Alerta } from '@/shared/ui/alerta';
import { EstadoVacio } from '@/shared/ui/estado-vacio';
import { InsigniaFase } from '@/shared/ui/insignia-fase';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { TarjetaEntrega } from '../entrega/tarjeta-entrega';

export const metadata: Metadata = { title: 'Inicio' };

export default function PaginaInicio() {
  return (
    <Suspense fallback={<p className="text-ink-muted">Cargando tu grupo…</p>}>
      <Contenido />
    </Suspense>
  );
}

/**
 * Inicio del participante, versión hito 1: evento, fase y quiénes de su grupo ya se registraron.
 * Los botones "Evaluar" se agregan en el hito 2 (formulario de evaluación).
 */
async function Contenido() {
  const usuario = await requerirSesion();
  const { db } = await obtenerContenedor();
  const inscripcion = await obtenerMiInscripcion(db, usuario.id);
  if (!inscripcion) redirect('/registro');
  if (!inscripcion.avisoAceptado) redirect('/privacidad');

  // Leer la hora DESPUÉS de leer la sesión: con Cache Components, new Date() solo se permite
  // en la parte dinámica de la página.
  const ahora = new Date();
  const fase = estadoDeFase(inscripcion.fase);
  const plazo = { fase: inscripcion.fase, fechaLimite: inscripcion.fechaLimite };

  // Estados vacíos del diseño v2.
  if (
    inscripcion.fase === 'cerrado' ||
    (fase.permiteEvaluar && !aceptaEvaluaciones(plazo, ahora))
  ) {
    return (
      <EstadoVacio
        insignia={<InsigniaFase fase="cerrado" />}
        titulo="El evento ya cerró"
        texto="Gracias por participar. Si pasas a entrevista te contactaremos por correo."
      />
    );
  }
  if (!fase.permiteEvaluar) {
    return (
      <>
        {pideEntrega({ fase: inscripcion.fase, fechaLimitePdf: inscripcion.fechaLimitePdf }) && (
          <TarjetaEntrega inscripcion={inscripcion} ahora={ahora} />
        )}
        <EstadoVacio
          insignia={<InsigniaFase fase={inscripcion.fase} />}
          titulo="La evaluación aún no abre"
          texto="Te avisaremos por correo cuando puedas evaluar. Revisa también tu carpeta de spam."
        />
        <ListaGrupo eventoId={inscripcion.eventoId} grupo={inscripcion.grupo} />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-headline font-extrabold">{inscripcion.eventoNombre}</h1>
        {inscripcion.fechaLimite && (
          <p className="text-ink-muted">
            Fecha límite: {formatearFechaLimite(inscripcion.fechaLimite)}
          </p>
        )}
      </div>

      {inscripcion.fechaLimite && cierraPronto(plazo, ahora) && (
        <Alerta tono="aviso">{textoCierre(inscripcion.fechaLimite, ahora)}</Alerta>
      )}
      <ListaGrupo eventoId={inscripcion.eventoId} grupo={inscripcion.grupo} evaluable />
    </>
  );
}

/**
 * Personas del grupo (las que ya vincularon su cuenta). Con `evaluable`, muestra el progreso
 * ("3 de 6 evaluados") y el botón Evaluar o la marca Enviado de cada una (diseño v2).
 */
async function ListaGrupo({
  eventoId,
  grupo,
  evaluable = false,
}: {
  eventoId: string;
  grupo: number;
  evaluable?: boolean;
}) {
  const { db } = await obtenerContenedor();
  const companeros = await listarCompaneros(db, eventoId);
  const hechos = companeros.filter((c) => c.yaEvaluado).length;
  return (
    <>
      {evaluable && (
        <Tarjeta className="flex flex-col gap-3">
          <h2 className="text-title font-bold">Tu progreso</h2>
          <p>
            <strong>{hechos}</strong> de {companeros.length} evaluados
          </p>
          <progress
            value={hechos}
            max={Math.max(companeros.length, 1)}
            aria-label="Evaluaciones enviadas"
            className="accent-ink h-3 w-full"
          />
        </Tarjeta>
      )}
      <Tarjeta className="flex flex-col gap-4">
        <h2 className="text-title font-bold">Personas del Grupo {grupo}</h2>
        <ul className="divide-outline flex flex-col divide-y">
          {companeros.map((c) => (
            <li key={c.id} className="flex min-h-11 items-center justify-between py-2">
              <span className="flex flex-col">
                <span className="font-bold">
                  {c.nombre}
                  {c.soyYo && <span className="text-ink-muted font-normal"> (Yo)</span>}
                </span>
                {c.soyYo && <span className="text-ink-muted text-sm">Autoevaluación</span>}
              </span>
              {evaluable &&
                (c.yaEvaluado ? (
                  <span className="bg-success-container rounded-full px-3 py-1 text-xs font-bold">
                    ✓ Enviado
                  </span>
                ) : (
                  <Link
                    href={`/evaluar/${c.id}`}
                    className="bg-primary inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-bold"
                    aria-label={`Evaluar a ${c.soyYo ? 'mí mismo' : c.nombre}`}
                  >
                    Evaluar
                  </Link>
                ))}
            </li>
          ))}
        </ul>
        <p className="text-ink-muted text-sm">Solo aparecen quienes ya vincularon su cuenta.</p>
      </Tarjeta>
    </>
  );
}
