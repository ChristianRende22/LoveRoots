import { describe, expect, it } from 'vitest';
import {
  entregaAbierta,
  esPdf,
  formatearTamano,
  nombreArchivoEntrega,
  pideEntrega,
} from './entrega';

const limite = new Date('2027-01-08T23:59:00-06:00');

describe('entregaAbierta', () => {
  it('abre en Registro antes de la fecha límite del PDF', () => {
    expect(
      entregaAbierta(
        { fase: 'registro', fechaLimitePdf: limite },
        new Date('2027-01-05T10:00:00-06:00'),
      ),
    ).toBe(true);
  });
  it('acepta justo en la fecha límite y rechaza un minuto después', () => {
    expect(entregaAbierta({ fase: 'registro', fechaLimitePdf: limite }, limite)).toBe(true);
    expect(
      entregaAbierta(
        { fase: 'registro', fechaLimitePdf: limite },
        new Date(limite.getTime() + 60_000),
      ),
    ).toBe(false);
  });
  it('no abre sin fecha límite ni fuera de Registro', () => {
    expect(entregaAbierta({ fase: 'registro', fechaLimitePdf: null }, new Date())).toBe(false);
    expect(
      entregaAbierta(
        { fase: 'evaluacion', fechaLimitePdf: limite },
        new Date('2027-01-01T00:00:00Z'),
      ),
    ).toBe(false);
    expect(
      entregaAbierta(
        { fase: 'borrador', fechaLimitePdf: limite },
        new Date('2027-01-01T00:00:00Z'),
      ),
    ).toBe(false);
  });
});

describe('pideEntrega', () => {
  it('solo si hay fecha límite y el evento aún no llegó a Evaluación', () => {
    expect(pideEntrega({ fase: 'registro', fechaLimitePdf: limite })).toBe(true);
    expect(pideEntrega({ fase: 'registro', fechaLimitePdf: null })).toBe(false);
    expect(pideEntrega({ fase: 'evaluacion', fechaLimitePdf: limite })).toBe(false);
  });
});

describe('nombreArchivoEntrega', () => {
  it('arma Grupo<número>_<evento> con guiones en lugar de espacios', () => {
    expect(nombreArchivoEntrega(4, 'Reclutamiento Enero 2027')).toBe(
      'Grupo4_Reclutamiento-Enero-2027.pdf',
    );
  });
  it('quita tildes y caracteres que los sistemas de archivos no aceptan', () => {
    expect(nombreArchivoEntrega(12, 'Evaluación: ¿Cómo vamos? / 2027')).toBe(
      'Grupo12_Evaluacion-Como-vamos-2027.pdf',
    );
  });
  it('si el nombre queda vacío usa "evento"', () => {
    expect(nombreArchivoEntrega(1, '???')).toBe('Grupo1_evento.pdf');
  });
  it('acorta nombres larguísimos', () => {
    expect(nombreArchivoEntrega(1, 'a'.repeat(300)).length).toBeLessThan(100);
  });
});

describe('esPdf', () => {
  const bytes = (texto: string) => new TextEncoder().encode(texto);
  it('acepta archivos que empiezan con %PDF-', () => {
    expect(esPdf(bytes('%PDF-1.7\n...'))).toBe(true);
  });
  it('rechaza un archivo renombrado a .pdf y los vacíos', () => {
    expect(esPdf(bytes('MZ\x90\x00 programa'))).toBe(false);
    expect(esPdf(new Uint8Array())).toBe(false);
    expect(esPdf(bytes('%PD'))).toBe(false);
  });
});

describe('formatearTamano', () => {
  it('usa B, KB y MB', () => {
    expect(formatearTamano(512)).toBe('512 B');
    expect(formatearTamano(2048)).toBe('2 KB');
    expect(formatearTamano(3.2 * 1024 * 1024)).toBe('3.2 MB');
  });
});
