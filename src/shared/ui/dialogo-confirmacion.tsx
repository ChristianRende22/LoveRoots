'use client';

import { useId, useRef, type ReactNode } from 'react';
import { Boton, type BotonProps } from './boton';

export interface DialogoConfirmacionProps {
  /** Texto del botón que abre el diálogo. */
  textoDisparador: string;
  varianteDisparador?: BotonProps['variante'];
  titulo: string;
  /** Explica la consecuencia de confirmar (los diseños v2 lo piden en cada acción delicada). */
  descripcion: ReactNode;
  /** El <form> con la acción real y su botón de confirmar. */
  children: ReactNode;
  deshabilitado?: boolean;
}

/**
 * Confirmación con <dialog> nativo + showModal().
 * Por qué nativo y no un modal hecho a mano: el navegador ya da foco atrapado, cierre con Esc,
 * fondo inerte y rol de diálogo para lectores de pantalla. Menos código y menos bugs de a11y.
 * Trade-off: animaciones más limitadas. Para esta app no importa.
 */
export function DialogoConfirmacion({
  textoDisparador,
  varianteDisparador = 'secundario',
  titulo,
  descripcion,
  children,
  deshabilitado,
}: DialogoConfirmacionProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const idDescripcion = useId();

  return (
    <>
      <Boton
        variante={varianteDisparador}
        disabled={deshabilitado}
        onClick={() => ref.current?.showModal()}
      >
        {textoDisparador}
      </Boton>
      <dialog
        ref={ref}
        aria-labelledby={idTitulo}
        aria-describedby={idDescripcion}
        className="bg-surface text-ink m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg p-6 backdrop:bg-black/40"
      >
        <h2 id={idTitulo} className="text-title font-bold">
          {titulo}
        </h2>
        <div id={idDescripcion} className="text-ink-muted mt-2 flex flex-col gap-2 text-sm">
          {descripcion}
        </div>
        <div className="mt-6 flex flex-col gap-4">{children}</div>
        <form method="dialog" className="mt-3">
          {/* method="dialog" cierra sin JavaScript extra. */}
          <Boton type="submit" variante="texto">
            Cancelar
          </Boton>
        </form>
      </dialog>
    </>
  );
}
