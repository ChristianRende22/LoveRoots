import { describe, expect, it } from 'vitest';
import { validarEvaluacion } from './evaluacion';

const texto = 'Organiza muy bien las tareas y escucha a todo el grupo.';
const notas = { comunicacion: 9, trabajoEquipo: 8, responsabilidad: 10, iniciativa: 7, empatia: 9 };

describe('validarEvaluacion', () => {
  it('acepta una evaluación completa y recorta espacios de los comentarios', () => {
    const r = validarEvaluacion({ notas, fortalezas: `  ${texto}  `, mejoras: texto });
    expect(r).toEqual({ ok: true, value: { notas, fortalezas: texto, mejoras: texto } });
  });

  it('devuelve TODOS los errores, uno por campo', () => {
    const r = validarEvaluacion({
      notas: { ...notas, comunicacion: null, iniciativa: 11 },
      fortalezas: 'corto',
      mejoras: 'x'.repeat(501),
    });
    expect(r).toEqual({
      ok: false,
      error: [
        { campo: 'comunicacion', error: 'NOTA_FALTANTE' },
        { campo: 'iniciativa', error: 'NOTA_FUERA_DE_RANGO' },
        { campo: 'fortalezas', error: 'COMENTARIO_CORTO' },
        { campo: 'mejoras', error: 'COMENTARIO_LARGO' },
      ],
    });
  });

  it('cuenta el largo sin espacios de los extremos (30 con espacios no alcanza)', () => {
    const casi = ' '.repeat(5) + 'x'.repeat(29) + ' '.repeat(5);
    const r = validarEvaluacion({ notas, fortalezas: casi, mejoras: texto });
    expect(r.ok).toBe(false);
    expect(validarEvaluacion({ notas, fortalezas: 'x'.repeat(30), mejoras: texto }).ok).toBe(true);
  });
});
