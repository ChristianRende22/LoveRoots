import { describe, expect, it } from 'vitest';
import { EventoRepositoryEnMemoria, eventoDePrueba, HistorialEnMemoria } from '@/test/fakes';
import type { DatosEvento } from '../domain/datos-evento';
import { CrearEvento } from './crear-evento';
import { EditarEvento } from './editar-evento';
import { EliminarEvento } from './eliminar-evento';

const ahora = new Date('2026-12-10T12:00:00Z');
const reloj = () => ahora;
const futuro = new Date('2027-01-10T23:59:00-06:00');
const pasado = new Date('2026-12-01T00:00:00Z');

function datos(cambios: Partial<DatosEvento> = {}): DatosEvento {
  return {
    nombre: 'Enero 2027',
    descripcion: null,
    fechaLimite: futuro,
    fechaLimitePdf: null,
    ...cambios,
  };
}

describe('CrearEvento', () => {
  it('crea en Borrador, limpia espacios y convierte descripción vacía en null', async () => {
    const eventos = new EventoRepositoryEnMemoria();
    const historial = new HistorialEnMemoria();
    const r = await new CrearEvento(eventos, historial, reloj).ejecutar(
      datos({ nombre: '  Reclutamiento Enero 2027 ', descripcion: '   ' }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({
      fase: 'borrador',
      nombre: 'Reclutamiento Enero 2027',
      descripcion: null,
    });
    expect(historial.entradas[0]?.accion).toBe('evento.crear');
  });

  it.each([
    [datos({ nombre: ' ' }), 'NOMBRE_VACIO'],
    [datos({ nombre: 'x'.repeat(121) }), 'NOMBRE_MUY_LARGO'],
    [datos({ descripcion: 'x'.repeat(501) }), 'DESCRIPCION_MUY_LARGA'],
    [datos({ fechaLimite: pasado }), 'FECHA_EN_EL_PASADO'],
    [datos({ fechaLimitePdf: pasado }), 'FECHA_PDF_EN_EL_PASADO'],
  ])('rechaza datos inválidos (%#) y no guarda nada', async (entrada, error) => {
    const eventos = new EventoRepositoryEnMemoria();
    const r = await new CrearEvento(eventos, new HistorialEnMemoria(), reloj).ejecutar(entrada);
    expect(r).toEqual({ ok: false, error });
    expect(eventos.eventos).toHaveLength(0);
  });

  it('permite crear sin fecha límite (se exige recién al abrir la evaluación)', async () => {
    const r = await new CrearEvento(
      new EventoRepositoryEnMemoria(),
      new HistorialEnMemoria(),
      reloj,
    ).ejecutar(datos({ fechaLimite: null }));
    expect(r.ok).toBe(true);
  });
});

describe('EditarEvento', () => {
  function armar(fase: 'borrador' | 'evaluacion' = 'borrador') {
    const eventos = new EventoRepositoryEnMemoria([eventoDePrueba({ fase, fechaLimite: futuro })]);
    const historial = new HistorialEnMemoria();
    return { eventos, historial, caso: new EditarEvento(eventos, historial, reloj) };
  }

  it('guarda los cambios y deja la fecha anterior y la nueva en el historial', async () => {
    const { caso, eventos, historial } = armar();
    const nueva = new Date('2027-01-12T23:59:00-06:00');
    const r = await caso.ejecutar(
      'e1',
      datos({ nombre: 'Nuevo', descripcion: 'Hola', fechaLimite: nueva }),
    );
    expect(r).toEqual({ ok: true, value: undefined });
    expect(await eventos.obtener('e1')).toMatchObject({
      nombre: 'Nuevo',
      descripcion: 'Hola',
      fechaLimite: nueva,
    });
    expect(historial.entradas[0]).toEqual({
      accion: 'evento.editar',
      eventoId: 'e1',
      detalle: {
        nombre: 'Nuevo',
        fechaLimiteAntes: futuro.toISOString(),
        fechaLimiteNueva: nueva.toISOString(),
      },
    });
  });

  it('no deja quitar la fecha límite con el evento en Evaluación', async () => {
    const { caso, historial } = armar('evaluacion');
    expect(await caso.ejecutar('e1', datos({ fechaLimite: null }))).toEqual({
      ok: false,
      error: 'FALTA_FECHA_LIMITE',
    });
    expect(historial.entradas).toHaveLength(0);
  });

  it('valida igual que crear y responde EVENTO_NO_EXISTE con id desconocido', async () => {
    const { caso } = armar();
    expect(await caso.ejecutar('e1', datos({ nombre: '' }))).toEqual({
      ok: false,
      error: 'NOMBRE_VACIO',
    });
    expect(await caso.ejecutar('nope', datos())).toEqual({ ok: false, error: 'EVENTO_NO_EXISTE' });
  });
});

describe('EliminarEvento', () => {
  function armar() {
    const eventos = new EventoRepositoryEnMemoria([eventoDePrueba({ nombre: 'Enero 2027' })]);
    const historial = new HistorialEnMemoria();
    return { eventos, historial, caso: new EliminarEvento(eventos, historial) };
  }

  it('borra solo si se escribe el nombre exacto, y lo deja en el historial', async () => {
    const { caso, eventos, historial } = armar();
    expect(await caso.ejecutar('e1', ' Enero 2027 ')).toEqual({ ok: true, value: undefined });
    expect(eventos.eventos).toHaveLength(0);
    expect(historial.entradas[0]).toEqual({
      accion: 'evento.eliminar',
      eventoId: 'e1',
      detalle: { nombre: 'Enero 2027' },
    });
  });

  it('borra los archivos del bucket antes que el evento (NUEVO-09)', async () => {
    const orden: string[] = [];
    const eventos = new EventoRepositoryEnMemoria([eventoDePrueba({ nombre: 'Enero 2027' })]);
    const eliminar = eventos.eliminar.bind(eventos);
    eventos.eliminar = async (id) => {
      orden.push('evento');
      await eliminar(id);
    };
    const archivos = {
      borrarArchivosDelEvento: async () => {
        orden.push('archivos');
      },
    };
    const caso = new EliminarEvento(eventos, new HistorialEnMemoria(), archivos);
    await caso.ejecutar('e1', 'Enero 2027');
    expect(orden).toEqual(['archivos', 'evento']);
  });

  it('no borra si la confirmación no coincide (mayúsculas incluidas)', async () => {
    const { caso, eventos, historial } = armar();
    expect(await caso.ejecutar('e1', 'enero 2027')).toEqual({
      ok: false,
      error: 'CONFIRMACION_NO_COINCIDE',
    });
    expect(eventos.eventos).toHaveLength(1);
    expect(historial.entradas).toHaveLength(0);
  });

  it('responde EVENTO_NO_EXISTE con id desconocido', async () => {
    const { caso } = armar();
    expect(await caso.ejecutar('nope', 'x')).toEqual({ ok: false, error: 'EVENTO_NO_EXISTE' });
  });
});
