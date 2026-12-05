'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import type { DatosEvento } from '@/modules/eventos/domain/datos-evento';
import { esNombreFase } from '@/modules/eventos/domain/fase';
import {
  MENSAJES_CAMBIAR_FASE,
  MENSAJES_DATOS_EVENTO,
  MENSAJES_EDITAR_EVENTO,
  MENSAJES_ELIMINAR_EVENTO,
} from '@/modules/eventos/ui/mensajes';
import { obtenerContenedor } from '@/server/contenedor';
import { requerirAdmin, requerirDueno } from '@/server/guardias';
import { desdeInputLocal } from '@/shared/lib/fechas';

export type EstadoFormulario = { error?: string; exito?: string };

/** Lee el formulario de evento. Las fechas vacías son null; una fecha mal escrita es error. */
function leerDatosEvento(
  datos: FormData,
): { ok: true; value: DatosEvento } | { ok: false; error: string } {
  const fecha = (campo: string) => {
    const texto = String(datos.get(campo) ?? '');
    return texto ? desdeInputLocal(texto) : null;
  };
  const fechaLimite = fecha('fechaLimite');
  const fechaLimitePdf = fecha('fechaLimitePdf');
  if (datos.get('fechaLimite') && !fechaLimite)
    return { ok: false, error: 'La fecha límite no es válida.' };
  if (datos.get('fechaLimitePdf') && !fechaLimitePdf) {
    return { ok: false, error: 'La fecha del PDF no es válida.' };
  }
  return {
    ok: true,
    value: {
      nombre: String(datos.get('nombre') ?? ''),
      descripcion: String(datos.get('descripcion') ?? ''),
      fechaLimite,
      fechaLimitePdf,
    },
  };
}

export async function crearEvento(
  _previo: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  await requerirAdmin();
  const entrada = leerDatosEvento(datos);
  if (!entrada.ok) return { error: entrada.error };
  const { crearEvento } = await obtenerContenedor();
  const r = await crearEvento.ejecutar(entrada.value);
  if (!r.ok) return { error: MENSAJES_DATOS_EVENTO[r.error] };
  redirect(`/admin/eventos/${r.value.id}`);
}

export async function editarEvento(
  _previo: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  await requerirAdmin();
  const eventoId = String(datos.get('eventoId') ?? '');
  const entrada = leerDatosEvento(datos);
  if (!entrada.ok) return { error: entrada.error };
  const { editarEvento } = await obtenerContenedor();
  const r = await editarEvento.ejecutar(eventoId, entrada.value);
  if (!r.ok) return { error: MENSAJES_EDITAR_EVENTO[r.error] };
  revalidatePath(`/admin/eventos/${eventoId}`);
  redirect(`/admin/eventos/${eventoId}`);
}

export async function eliminarEvento(
  _previo: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  await requerirDueno(); // RF-26. La política eventos_delete lo vuelve a exigir en la base.
  const { eliminarEvento } = await obtenerContenedor();
  const r = await eliminarEvento.ejecutar(
    String(datos.get('eventoId') ?? ''),
    String(datos.get('confirmacion') ?? ''),
  );
  if (!r.ok) return { error: MENSAJES_ELIMINAR_EVENTO[r.error] };
  revalidatePath('/admin');
  redirect('/admin');
}

export async function cambiarFase(
  _previo: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  await requerirAdmin();
  const contenedor = await obtenerContenedor();
  const eventoId = String(datos.get('eventoId') ?? '');
  const hacia = String(datos.get('hacia') ?? '');
  if (!esNombreFase(hacia)) return { error: 'Fase desconocida.' };

  const r = await contenedor.cambiarFaseEvento.ejecutar(eventoId, hacia);
  if (!r.ok) return { error: MENSAJES_CAMBIAR_FASE[r.error] };

  if (hacia === 'evaluacion') {
    // Aviso 1 de NUEVO-07. after(): se envía DESPUÉS de responder, así el admin no espera
    // a que salgan 120 correos. Es "best effort": si falla, queda el botón Recordar a pendientes.
    // El caso de uso se arma ANTES (con la sesión del request) y solo se ejecuta adentro.
    const aviso = contenedor.notificarApertura();
    after(async () => {
      const resultado = await aviso.ejecutar(eventoId);
      if (!resultado.ok) console.error('Aviso de apertura no enviado:', resultado.error);
    });
  }
  revalidatePath(`/admin/eventos/${eventoId}`);
  return {
    exito:
      hacia === 'evaluacion'
        ? 'Evaluación abierta. Estamos enviando el aviso por correo.'
        : 'Fase actualizada.',
  };
}

export async function recordarPendientes(
  _previo: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  await requerirAdmin();
  const eventoId = String(datos.get('eventoId') ?? '');
  const { recordarPendientes } = await obtenerContenedor();
  const r = await recordarPendientes().ejecutar(eventoId);
  if (!r.ok) {
    return {
      error:
        r.error === 'EVENTO_NO_EXISTE'
          ? 'No encontramos el evento.'
          : 'Solo se puede recordar con la evaluación abierta.',
    };
  }
  const { enviados, fallidos } = r.value;
  if (enviados === 0 && fallidos === 0) return { exito: 'Nadie tiene evaluaciones pendientes.' };
  return {
    exito: `Recordatorio enviado a ${enviados} persona${enviados === 1 ? '' : 's'}.`,
    ...(fallidos > 0 && {
      error: `${fallidos} correo${fallidos === 1 ? '' : 's'} no se pudo enviar.`,
    }),
  };
}
