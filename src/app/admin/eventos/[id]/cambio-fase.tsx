'use client';

import { useActionState } from 'react';
import { estadoDeFase, type NombreFase } from '@/modules/eventos/domain/fase';
import { textoTransicion } from '@/modules/eventos/ui/transiciones';
import { Alerta } from '@/shared/ui/alerta';
import { Boton } from '@/shared/ui/boton';
import { DialogoConfirmacion } from '@/shared/ui/dialogo-confirmacion';
import { cambiarFase, type EstadoFormulario } from '../../acciones';

/**
 * "Pasar a X" con confirmación que explica la consecuencia (diseño v2).
 * Los botones salen del State (fase.ts): solo aparecen las transiciones permitidas.
 */
export function CambioFase({ eventoId, fase }: { eventoId: string; fase: NombreFase }) {
  const [estado, accion, enviando] = useActionState<EstadoFormulario, FormData>(cambiarFase, {});
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {estadoDeFase(fase).siguientes.map((hacia) => {
          const texto = textoTransicion(fase, hacia);
          return (
            <DialogoConfirmacion
              key={hacia}
              textoDisparador={texto.boton}
              varianteDisparador={hacia === 'borrador' ? 'secundario' : 'acento'}
              titulo={texto.titulo}
              descripcion={texto.consecuencia}
              deshabilitado={enviando}
            >
              <form action={accion}>
                <input type="hidden" name="eventoId" value={eventoId} />
                <input type="hidden" name="hacia" value={hacia} />
                <Boton type="submit" variante="acento" anchoCompleto disabled={enviando}>
                  {texto.boton}
                </Boton>
              </form>
            </DialogoConfirmacion>
          );
        })}
      </div>
      {estado.error && <Alerta tono="error">{estado.error}</Alerta>}
      {estado.exito && <Alerta tono="exito">{estado.exito}</Alerta>}
    </div>
  );
}
