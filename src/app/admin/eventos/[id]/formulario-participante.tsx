'use client';

import { useActionState, useEffect, useRef } from 'react';
import type { ParticipanteAdmin } from '@/modules/participantes/domain/gestion-participantes';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { CampoTexto } from '@/shared/ui/campo-texto';
import { guardarParticipante, type EstadoParticipante } from './acciones-participantes';

/** Formulario de agregar/editar dentro del diálogo. Se cierra solo al guardar bien. */
export function FormularioParticipante({
  eventoId,
  participante,
}: {
  eventoId: string;
  participante?: ParticipanteAdmin;
}) {
  const [estado, accion, enviando] = useActionState<EstadoParticipante, FormData>(
    guardarParticipante,
    {},
  );
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!estado.exito) return;
    if (!participante) ref.current?.reset();
    ref.current?.closest('dialog')?.close();
  }, [estado, participante]);

  const grupoBloqueado = participante?.tieneEnvios ?? false;
  return (
    <form ref={ref} action={accion} className="flex flex-col gap-4">
      <input type="hidden" name="eventoId" value={eventoId} />
      <input type="hidden" name="id" value={participante?.id ?? ''} />
      <CampoTexto
        etiqueta="Carnet (8 dígitos)"
        name="carnet"
        inputMode="numeric"
        maxLength={8}
        required
        defaultValue={participante?.carnet}
        readOnly={participante?.vinculado}
        ayuda={
          participante?.vinculado
            ? 'Ya vinculó su cuenta: el carnet no se puede cambiar.'
            : undefined
        }
      />
      <CampoTexto
        etiqueta="Nombre completo"
        name="nombre"
        maxLength={120}
        required
        defaultValue={participante?.nombre}
      />
      <CampoTexto
        etiqueta="Grupo"
        name="grupo"
        type="number"
        min={1}
        required
        defaultValue={participante?.grupo}
        readOnly={grupoBloqueado}
        ayuda={
          grupoBloqueado ? 'Ya hay evaluaciones enviadas: no se puede cambiar de grupo.' : undefined
        }
      />
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      <Boton type="submit" variante="acento" anchoCompleto disabled={enviando}>
        {enviando ? 'Guardando…' : 'Guardar'}
      </Boton>
    </form>
  );
}
