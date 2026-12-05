import { err, ok, type Result } from '@/shared/domain/result';
import { COMENTARIO_MAXIMO, COMENTARIO_MINIMO, CRITERIOS, type Notas } from './criterios';

/** Lo que llena el participante. Notas en null mientras no elige. */
export interface EntradaEvaluacion {
  notas: Partial<Record<keyof Notas, number | null>>;
  fortalezas: string;
  mejoras: string;
}

/** Evaluación ya validada: lista para mandarse a la base. */
export interface EvaluacionValida {
  notas: Notas;
  fortalezas: string;
  mejoras: string;
}

export type ErrorCampo =
  | { campo: keyof Notas; error: 'NOTA_FALTANTE' | 'NOTA_FUERA_DE_RANGO' }
  | { campo: 'fortalezas' | 'mejoras'; error: 'COMENTARIO_CORTO' | 'COMENTARIO_LARGO' };

/** Largo real que cuenta la base: sin espacios al inicio y al final (btrim). */
export const largoComentario = (texto: string) => texto.trim().length;

function revisarComentario(campo: 'fortalezas' | 'mejoras', texto: string): ErrorCampo | null {
  const largo = largoComentario(texto);
  if (largo < COMENTARIO_MINIMO) return { campo, error: 'COMENTARIO_CORTO' };
  if (largo > COMENTARIO_MAXIMO) return { campo, error: 'COMENTARIO_LARGO' };
  return null;
}

/**
 * Valida TODO de una vez y devuelve la lista de errores por campo, para marcar cada uno
 * en el formulario (no solo el primero). Las mismas reglas las vuelve a exigir la base
 * con CHECKs: esto es para dar buen feedback, no la seguridad.
 */
export function validarEvaluacion(
  entrada: EntradaEvaluacion,
): Result<EvaluacionValida, ErrorCampo[]> {
  const errores: ErrorCampo[] = [];
  const notas = {} as Notas;
  for (const { clave } of CRITERIOS) {
    const nota = entrada.notas[clave];
    if (nota === null || nota === undefined) errores.push({ campo: clave, error: 'NOTA_FALTANTE' });
    else if (!Number.isInteger(nota) || nota < 1 || nota > 10) {
      errores.push({ campo: clave, error: 'NOTA_FUERA_DE_RANGO' });
    } else notas[clave] = nota;
  }
  for (const campo of ['fortalezas', 'mejoras'] as const) {
    const e = revisarComentario(campo, entrada[campo]);
    if (e) errores.push(e);
  }
  if (errores.length > 0) return err(errores);
  return ok({ notas, fortalezas: entrada.fortalezas.trim(), mejoras: entrada.mejoras.trim() });
}
