import { describe, expect, it } from 'vitest';
import {
  EventoRepositoryEnMemoria,
  eventoDePrueba,
  GestionParticipantesEnMemoria,
  HistorialEnMemoria,
} from '@/test/fakes';
import { AsignarLider, EliminarParticipante, GuardarParticipante } from './gestionar-participantes';

function armar() {
  const eventos = new EventoRepositoryEnMemoria([eventoDePrueba({ fase: 'evaluacion' })]);
  const gestion = new GestionParticipantesEnMemoria([
    {
      id: 'p1',
      carnet: '20230418',
      nombre: 'Ana López',
      grupo: 1,
      vinculado: true,
      esLider: false,
      tieneEnvios: true,
    },
    {
      id: 'p2',
      carnet: '20230112',
      nombre: 'Luis Méndez',
      grupo: 1,
      vinculado: false,
      esLider: false,
      tieneEnvios: false,
    },
  ]);
  const historial = new HistorialEnMemoria();
  return {
    gestion,
    historial,
    guardar: new GuardarParticipante(eventos, gestion, historial),
    eliminar: new EliminarParticipante(gestion, historial),
    lider: new AsignarLider(gestion, historial),
  };
}

describe('GuardarParticipante', () => {
  it('agrega a alguien que faltó en el Excel, con nombre limpio', async () => {
    const { guardar, gestion, historial } = armar();
    const r = await guardar.ejecutar('e1', {
      id: null,
      carnet: ' 20239999 ',
      nombre: 'Sofía   Ruiz',
      grupo: '3',
    });
    expect(r.ok).toBe(true);
    expect(gestion.lista.at(-1)).toMatchObject({
      carnet: '20239999',
      nombre: 'Sofía Ruiz',
      grupo: 3,
    });
    expect(historial.entradas[0]?.accion).toBe('participante.agregar');
  });

  it('edita y registra participante.editar', async () => {
    const { guardar, gestion, historial } = armar();
    expect(
      (
        await guardar.ejecutar('e1', {
          id: 'p2',
          carnet: '20230112',
          nombre: 'Luis M.',
          grupo: '2',
        })
      ).ok,
    ).toBe(true);
    expect(gestion.lista.find((p) => p.id === 'p2')).toMatchObject({ nombre: 'Luis M.', grupo: 2 });
    expect(historial.entradas[0]?.accion).toBe('participante.editar');
  });

  it('usa las mismas validaciones del Excel', async () => {
    const { guardar } = armar();
    expect(
      await guardar.ejecutar('e1', { id: null, carnet: '123', nombre: 'X', grupo: '1' }),
    ).toEqual({
      ok: false,
      error: 'CARNET_FORMATO_INVALIDO',
    });
    expect(
      await guardar.ejecutar('e1', { id: null, carnet: '20239999', nombre: 'X', grupo: '1.5' }),
    ).toEqual({
      ok: false,
      error: 'GRUPO_INVALIDO',
    });
  });

  it('traduce las reglas de la base: grupo bloqueado por envíos y carnet duplicado', async () => {
    const { guardar, historial } = armar();
    expect(
      await guardar.ejecutar('e1', {
        id: 'p1',
        carnet: '20230418',
        nombre: 'Ana López',
        grupo: '2',
      }),
    ).toEqual({
      ok: false,
      error: 'GRUPO_BLOQUEADO_POR_ENVIOS',
    });
    expect(
      await guardar.ejecutar('e1', { id: null, carnet: '20230112', nombre: 'Otro', grupo: '1' }),
    ).toEqual({
      ok: false,
      error: 'CARNET_DUPLICADO',
    });
    expect(historial.entradas).toHaveLength(0);
  });

  it('responde EVENTO_NO_EXISTE con id desconocido', async () => {
    const { guardar } = armar();
    expect(
      await guardar.ejecutar('nope', { id: null, carnet: '20239999', nombre: 'X', grupo: '1' }),
    ).toEqual({
      ok: false,
      error: 'EVENTO_NO_EXISTE',
    });
  });
});

describe('EliminarParticipante y AsignarLider', () => {
  it('elimina y deja carnet y nombre en el historial', async () => {
    const { eliminar, gestion, historial } = armar();
    await eliminar.ejecutar('e1', { id: 'p2', carnet: '20230112', nombre: 'Luis Méndez' });
    expect(gestion.lista.map((p) => p.id)).toEqual(['p1']);
    expect(historial.entradas[0]).toEqual({
      accion: 'participante.eliminar',
      eventoId: 'e1',
      detalle: { carnet: '20230112', nombre: 'Luis Méndez' },
    });
  });

  it('marca líder y desmarca al anterior del mismo grupo', async () => {
    const { lider, gestion } = armar();
    await lider.ejecutar('e1', { id: 'p1', nombre: 'Ana López', grupo: 1 });
    await lider.ejecutar('e1', { id: 'p2', nombre: 'Luis Méndez', grupo: 1 });
    expect(gestion.lista.map((p) => p.esLider)).toEqual([false, true]);
  });
});
