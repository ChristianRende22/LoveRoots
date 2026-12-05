import type { ErrorImportacion } from '../application/importar-participantes';
import type { ErrorFila } from '../domain/validacion-importacion';

/** Textos de la pantalla "Vista previa y validación" de Stitch. */
export const MENSAJES_FILA: Record<ErrorFila, string> = {
  CARNET_VACIO: 'Falta el carnet',
  CARNET_FORMATO_INVALIDO: 'Carnet debe tener 8 dígitos',
  CARNET_REPETIDO: 'Carnet repetido',
  NOMBRE_VACIO: 'Falta el nombre',
  NOMBRE_MUY_LARGO: 'Nombre de más de 120 caracteres',
  GRUPO_VACIO: 'Grupo vacío',
  GRUPO_INVALIDO: 'Grupo debe ser un número entero',
};

export const MENSAJES_IMPORTACION: Record<ErrorImportacion, string> = {
  EVENTO_NO_EXISTE: 'No encontramos el evento.',
  FASE_NO_PERMITE_IMPORTAR: 'Solo se puede importar con el evento en Borrador o Registro.',
  SIN_FILAS_VALIDAS: 'El archivo no tiene ninguna fila válida.',
};
