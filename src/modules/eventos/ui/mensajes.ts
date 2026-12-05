import type { ErrorCambiarFase } from '../application/cambiar-fase-evento';
import type { ErrorEditarEvento } from '../application/editar-evento';
import type { ErrorEliminarEvento } from '../application/eliminar-evento';
import type { ErrorDatosEvento } from '../domain/datos-evento';

/** Textos para el usuario. Record<Error, string> obliga a cubrir cada código: si se agrega uno, TS avisa. */
export const MENSAJES_DATOS_EVENTO: Record<ErrorDatosEvento, string> = {
  NOMBRE_VACIO: 'Ponle un nombre al evento.',
  NOMBRE_MUY_LARGO: 'El nombre puede tener hasta 120 caracteres.',
  DESCRIPCION_MUY_LARGA: 'La descripción puede tener hasta 500 caracteres.',
  FECHA_EN_EL_PASADO: 'La fecha límite de evaluación tiene que ser en el futuro.',
  FECHA_PDF_EN_EL_PASADO: 'La fecha límite del PDF tiene que ser en el futuro.',
};

export const MENSAJES_EDITAR_EVENTO: Record<ErrorEditarEvento, string> = {
  ...MENSAJES_DATOS_EVENTO,
  EVENTO_NO_EXISTE: 'No encontramos el evento.',
  FALTA_FECHA_LIMITE: 'Con la evaluación abierta, la fecha límite es obligatoria.',
};

export const MENSAJES_ELIMINAR_EVENTO: Record<ErrorEliminarEvento, string> = {
  EVENTO_NO_EXISTE: 'No encontramos el evento.',
  CONFIRMACION_NO_COINCIDE: 'El nombre no coincide. Escríbelo exactamente igual para confirmar.',
};

export const MENSAJES_CAMBIAR_FASE: Record<ErrorCambiarFase, string> = {
  EVENTO_NO_EXISTE: 'No encontramos el evento.',
  TRANSICION_NO_PERMITIDA: 'El evento no puede pasar a esa fase desde la fase actual.',
  FALTA_FECHA_LIMITE: 'Define la fecha límite antes de abrir la evaluación.',
  FECHA_LIMITE_VENCIDA: 'La fecha límite ya pasó. Amplíala antes de abrir la evaluación.',
};
