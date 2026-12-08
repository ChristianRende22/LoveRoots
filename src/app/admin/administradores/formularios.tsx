'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { CampoTexto } from '@/shared/ui/campo-texto';
import {
  agregarAdministrador,
  cambiarRolDueno,
  quitarAdministrador,
  type EstadoAdmin,
} from './acciones';

export function FormularioAgregarAdmin() {
  const [estado, accion, enviando] = useActionState<EstadoAdmin, FormData>(
    agregarAdministrador,
    {},
  );
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.exito) ref.current?.reset();
  }, [estado]);

  return (
    <form ref={ref} action={accion} className="flex flex-col gap-4">
      <CampoTexto
        etiqueta="Correo de Google"
        name="correo"
        type="email"
        autoComplete="off"
        required
      />
      <CampoTexto
        etiqueta="Carnet de 8 dígitos"
        name="carnet"
        inputMode="numeric"
        maxLength={8}
        required
      />
      <Alerta tono="info">Un admin no podrá ver los eventos en los que participó.</Alerta>
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      {estado.exito && <Alerta tono="exito">{estado.exito}</Alerta>}
      <Boton type="submit" variante="acento" anchoCompleto disabled={enviando}>
        {enviando ? 'Agregando…' : 'Agregar administrador'}
      </Boton>
    </form>
  );
}

export function FormularioQuitarAdmin({ id }: { id: string }) {
  const [estado, accion, enviando] = useActionState<EstadoAdmin, FormData>(quitarAdministrador, {});
  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      <Boton type="submit" variante="peligro" anchoCompleto disabled={enviando}>
        Quitar acceso
      </Boton>
    </form>
  );
}

/** Confirma "Hacer dueño" o "Volver admin". */
export function FormularioCambiarRol({ id, hacerDueno }: { id: string; hacerDueno: boolean }) {
  const [estado, accion, enviando] = useActionState<EstadoAdmin, FormData>(cambiarRolDueno, {});
  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="dueno" value={hacerDueno ? 'si' : 'no'} />
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      {estado.exito && <Alerta tono="exito">{estado.exito}</Alerta>}
      <Boton
        type="submit"
        variante={hacerDueno ? 'acento' : 'peligro'}
        anchoCompleto
        disabled={enviando}
      >
        {hacerDueno ? 'Sí, hacer dueño' : 'Sí, volver admin'}
      </Boton>
    </form>
  );
}
