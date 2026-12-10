import type { ErrorEntrega } from '../domain/entrega';

/** Textos en español para los errores de la entrega de PDF y del liderazgo (NUEVO-09). */
export const MENSAJES_ENTREGA: Record<ErrorEntrega, string> = {
  NO_AUTORIZADO: 'No participas en este evento.',
  FUERA_DE_FASE: 'El liderazgo solo se puede cambiar mientras el evento está en Registro.',
  YA_HAY_LIDER: 'Tu grupo ya tiene líder. Actualiza la página para ver quién es.',
  NO_ES_LIDER: 'Solo el líder del grupo puede hacer esto.',
  DESTINO_INVALIDO: 'Elige a alguien de tu grupo que ya haya entrado con su cuenta.',
  ENTREGA_CERRADA: 'La entrega ya cerró o este evento no la pide.',
  NO_ES_PDF: 'El archivo no es un PDF válido.',
  ARCHIVO_INVALIDO: 'El archivo pesa más de 10 MB.',
  ARCHIVO_NO_ENCONTRADO: 'No se pudo subir el archivo. Inténtalo de nuevo.',
  RUTA_INVALIDA: 'No se pudo subir el archivo. Inténtalo de nuevo.',
};
