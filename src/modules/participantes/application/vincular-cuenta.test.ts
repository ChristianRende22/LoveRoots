import { beforeEach, describe, expect, it } from 'vitest';
import {
  EventoRepositoryEnMemoria,
  eventoDePrueba,
  ParticipanteRepositoryEnMemoria,
} from '@/test/fakes';
import { PrevisualizarCarnet, VincularCuenta } from './vincular-cuenta';

describe('Primer ingreso: previsualizar y vincular carnet', () => {
  let eventos: EventoRepositoryEnMemoria;
  let participantes: ParticipanteRepositoryEnMemoria;

  beforeEach(() => {
    eventos = new EventoRepositoryEnMemoria([
      eventoDePrueba({ id: 'abierto', nombre: 'Enero 2027', fase: 'registro' }),
      eventoDePrueba({ id: 'borrador', nombre: 'Borrador', fase: 'borrador' }),
    ]);
    participantes = new ParticipanteRepositoryEnMemoria([
      { eventoId: 'abierto', carnet: '20230418', nombre: 'Ana López', grupo: 4, userId: null },
      {
        eventoId: 'abierto',
        carnet: '20230112',
        nombre: 'Camila Rojas',
        grupo: 4,
        userId: 'u-otra',
      },
      { eventoId: 'borrador', carnet: '20230418', nombre: 'Ana López', grupo: 1, userId: null },
    ]);
  });

  it('muestra nombre y grupo antes de confirmar', async () => {
    const r = await new PrevisualizarCarnet(eventos, participantes).ejecutar('abierto', '20230418');
    expect(r).toEqual({ ok: true, value: { nombre: 'Ana López', grupo: 4, yaVinculado: false } });
  });

  it('valida el formato antes de ir a la base de datos', async () => {
    const r = await new PrevisualizarCarnet(eventos, participantes).ejecutar(
      'abierto',
      '2023-0418',
    );
    expect(r).toEqual({ ok: false, error: 'CARNET_FORMATO_INVALIDO' });
  });

  it('avisa si el carnet no está en la lista del evento', async () => {
    const r = await new PrevisualizarCarnet(eventos, participantes).ejecutar('abierto', '99999999');
    expect(r).toEqual({ ok: false, error: 'CARNET_NO_ENCONTRADO' });
  });

  it('avisa si el carnet ya lo usó otra cuenta (RF-05)', async () => {
    const r = await new PrevisualizarCarnet(eventos, participantes).ejecutar('abierto', '20230112');
    expect(r).toEqual({ ok: false, error: 'CARNET_YA_VINCULADO' });
  });

  it('no deja registrarse en un evento en Borrador', async () => {
    const r = await new VincularCuenta(eventos, participantes).ejecutar('borrador', '20230418');
    expect(r).toEqual({ ok: false, error: 'EVENTO_NO_ACEPTA_REGISTRO' });
  });

  it('vincula la cuenta y no deja usar la misma cuenta para otro carnet del evento', async () => {
    participantes.participantes.push({
      eventoId: 'abierto',
      carnet: '20230245',
      nombre: 'Mateo Silva',
      grupo: 4,
      userId: null,
    });
    const vincular = new VincularCuenta(eventos, participantes);
    expect(await vincular.ejecutar('abierto', '20230418')).toEqual({ ok: true, value: undefined });
    expect(await vincular.ejecutar('abierto', '20230245')).toEqual({
      ok: false,
      error: 'CUENTA_YA_VINCULADA',
    });
  });

  it('es idempotente: confirmar dos veces el mismo carnet no falla', async () => {
    const vincular = new VincularCuenta(eventos, participantes);
    await vincular.ejecutar('abierto', '20230418');
    expect(await vincular.ejecutar('abierto', '20230418')).toEqual({ ok: true, value: undefined });
  });
});
