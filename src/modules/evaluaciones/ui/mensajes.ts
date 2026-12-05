import type { ErrorEnvio } from '../domain/evaluacion-repository';
import type { ErrorCampo } from '../domain/evaluacion';

export const MENSAJES_ENVIO: Record<ErrorEnvio, string> = {
  EVENTO_NO_ACEPTA_EVALUACIONES: 'La evaluación ya cerró o todavía no abre. No se guardó nada.',
  NO_REGISTRADO: 'Tu cuenta no está vinculada a este evento.',
  EVALUADO_NO_VALIDO: 'Esa persona no es parte de tu grupo.',
  YA_ENVIADA: 'Ya habías enviado esta evaluación. No se puede cambiar.',
  DATOS_INVALIDOS: 'Revisa las notas y los comentarios.',
};

export function mensajeCampo(e: ErrorCampo): string {
  switch (e.error) {
    case 'NOTA_FALTANTE':
      return 'Elige una nota del 1 al 10.';
    case 'NOTA_FUERA_DE_RANGO':
      return 'La nota debe ser del 1 al 10.';
    case 'COMENTARIO_CORTO':
      return 'Escribe al menos 30 caracteres.';
    case 'COMENTARIO_LARGO':
      return 'Máximo 500 caracteres.';
  }
}
