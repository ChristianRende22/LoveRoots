import type { ErrorGuardarParticipante } from '../application/gestionar-participantes';
import type { ErrorVinculacion } from '../application/vincular-cuenta';

/**
 * Traduce códigos de error del dominio a texto para la persona.
 * Un Record con TODOS los códigos: si el dominio agrega uno nuevo, TypeScript marca error aquí
 * hasta que alguien escriba su mensaje. Nunca se le muestra un "CARNET_YA_VINCULADO" al usuario.
 */
export const MENSAJES_VINCULACION: Record<ErrorVinculacion, string> = {
  CARNET_VACIO: 'Escribe tu número de carnet.',
  CARNET_FORMATO_INVALIDO: 'El carnet debe tener exactamente 8 dígitos.',
  CARNET_NO_ENCONTRADO:
    'No encontramos este carnet en el evento. Revisa que esté bien escrito o contacta al equipo de LoveRoots.',
  CARNET_YA_VINCULADO:
    'Este carnet ya está vinculado a otra cuenta de Google. Si eres tú, contacta al equipo de LoveRoots.',
  CUENTA_YA_VINCULADA: 'Tu cuenta de Google ya está vinculada a otro carnet en este proceso.',
  EVENTO_NO_EXISTE: 'No encontramos el proceso. Recarga la página.',
  EVENTO_NO_ACEPTA_REGISTRO: 'El registro para este proceso no está abierto ahora.',
};

export const MENSAJES_GUARDAR_PARTICIPANTE: Record<ErrorGuardarParticipante, string> = {
  EVENTO_NO_EXISTE: 'No encontramos el evento.',
  CARNET_VACIO: 'Escribe el carnet.',
  CARNET_FORMATO_INVALIDO: 'El carnet debe tener 8 dígitos, sin guiones.',
  NOMBRE_VACIO: 'Escribe el nombre.',
  NOMBRE_MUY_LARGO: 'El nombre puede tener hasta 120 caracteres.',
  GRUPO_VACIO: 'Escribe el número de grupo.',
  GRUPO_INVALIDO: 'El grupo debe ser un número entero mayor que 0.',
  EVENTO_CERRADO: 'El evento está cerrado: ya no se pueden hacer cambios.',
  NO_ENCONTRADO: 'Ese participante ya no existe.',
  CARNET_VINCULADO: 'No se puede cambiar el carnet de alguien que ya vinculó su cuenta.',
  CARNET_DUPLICADO: 'Ya hay otro participante con ese carnet en este evento.',
  GRUPO_BLOQUEADO_POR_ENVIOS:
    'No se puede cambiar de grupo: ya hay evaluaciones enviadas por o para esta persona.',
};
