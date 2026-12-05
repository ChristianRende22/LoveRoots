'use client';

import { useActionState, useState } from 'react';
import { iniciales } from '@/modules/acceso/domain/usuario';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { CampoTexto } from '@/shared/ui/campo-texto';
import { Tarjeta } from '@/shared/ui/tarjeta';
import { buscarCarnet, confirmarCarnet, type EstadoRegistro } from './acciones';

const INICIAL: EstadoRegistro = { paso: 'carnet' };

/** Pantalla "Primer ingreso" de Stitch: carnet y confirmación de nombre y grupo (RF-04). */
export function FormularioCarnet({
  eventoId,
  eventoNombre,
  correoContacto,
}: {
  eventoId: string;
  eventoNombre: string;
  correoContacto?: string;
}) {
  const [busqueda, buscar, buscando] = useActionState(buscarCarnet, INICIAL);
  const [confirmacion, confirmar, confirmando] = useActionState(confirmarCarnet, INICIAL);
  // "No soy yo" vuelve al paso del carnet sin llamar al servidor.
  const [descartado, setDescartado] = useState<string | null>(null);

  const error = confirmacion.paso === 'carnet' ? confirmacion.error : undefined;
  const mostrarConfirmacion =
    busqueda.paso === 'confirmar' && descartado !== busqueda.carnet && !error;

  if (mostrarConfirmacion) {
    return (
      <Tarjeta className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="bg-primary-container flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-bold"
          >
            {iniciales(busqueda.nombre)}
          </span>
          <div>
            <h2 className="text-title font-bold">
              ¿Eres {busqueda.nombre}, Grupo {busqueda.grupo}?
            </h2>
            <p className="text-ink-muted text-sm">
              Carnet {busqueda.carnet} · {eventoNombre}
            </p>
          </div>
        </div>
        <form action={confirmar} className="flex flex-col gap-3 sm:flex-row-reverse">
          <input type="hidden" name="eventoId" value={eventoId} />
          <input type="hidden" name="carnet" value={busqueda.carnet} />
          <Boton type="submit" disabled={confirmando} anchoCompleto>
            {confirmando ? 'Vinculando…' : 'Sí, soy yo'}
          </Boton>
          <Boton variante="secundario" anchoCompleto onClick={() => setDescartado(busqueda.carnet)}>
            No soy yo
          </Boton>
        </form>
      </Tarjeta>
    );
  }

  const errorCarnet = error ?? (busqueda.paso === 'carnet' ? busqueda.error : undefined);
  const pedirContacto =
    (confirmacion.paso === 'carnet' && confirmacion.pedirContacto) ||
    (busqueda.paso === 'carnet' && busqueda.pedirContacto && !error);
  return (
    <form action={buscar} className="flex flex-col gap-4">
      <input type="hidden" name="eventoId" value={eventoId} />
      <CampoTexto
        etiqueta="Carnet"
        name="carnet"
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        pattern="[0-9]{8}"
        required
        defaultValue={busqueda.paso === 'carnet' ? busqueda.carnet : ''}
        ayuda="8 dígitos numéricos, sin guiones"
        error={errorCarnet}
      />
      {pedirContacto && <Contacto correo={correoContacto} />}
      {descartado && !errorCarnet && (
        <Alerta tono="info">
          Si no eres la persona que apareció, revisa que tu carnet esté bien escrito.{' '}
          <Contacto correo={correoContacto} enLinea />
        </Alerta>
      )}
      <Boton type="submit" disabled={buscando}>
        {buscando ? 'Buscando…' : 'Continuar'}
      </Boton>
    </form>
  );
}

/** Enlace al correo del equipo si está configurado; si no, solo el texto. */
function Contacto({ correo, enLinea }: { correo?: string; enLinea?: boolean }) {
  const contenido = correo ? (
    <>
      Escribe al equipo de LoveRoots:{' '}
      <a href={`mailto:${correo}`} className="font-bold underline underline-offset-4">
        {correo}
      </a>
    </>
  ) : (
    'Si el problema sigue, contacta al equipo de LoveRoots.'
  );
  return enLinea ? <span>{contenido}</span> : <p className="text-sm">{contenido}</p>;
}
