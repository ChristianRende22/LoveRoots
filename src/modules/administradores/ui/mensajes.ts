import type { ErrorAgregarAdmin, ErrorQuitarAdmin } from '../application/gestionar-administradores';

export const MENSAJES_AGREGAR_ADMIN: Record<ErrorAgregarAdmin, string> = {
  CORREO_INVALIDO: 'Escribe un correo válido, por ejemplo nombre@gmail.com.',
  CARNET_INVALIDO: 'El carnet debe tener 8 dígitos, sin guiones.',
  CORREO_DUPLICADO: 'Ese correo ya tiene acceso.',
  CARNET_DUPLICADO: 'Ese carnet ya está asignado a otro admin.',
};

export const MENSAJES_QUITAR_ADMIN: Record<ErrorQuitarAdmin, string> = {
  NO_EXISTE: 'Ese admin ya no existe.',
  ES_DUENO: 'No se puede quitar el acceso a un dueño desde la app.',
};
