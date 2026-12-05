import { describe, expect, it } from 'vitest';
import { AdministradoresEnMemoria, HistorialEnMemoria } from '@/test/fakes';
import { AgregarAdministrador, QuitarAdministrador } from './gestionar-administradores';

function armar() {
  const admins = new AdministradoresEnMemoria([
    {
      id: 'a1',
      nombre: 'Dueña',
      correo: 'duena@gmail.com',
      carnet: '20200001',
      esDueno: true,
      agregadoEn: new Date('2026-12-01T00:00:00Z'),
      vinculado: true,
    },
  ]);
  const historial = new HistorialEnMemoria();
  return {
    admins,
    historial,
    agregar: new AgregarAdministrador(admins, historial),
    quitar: new QuitarAdministrador(admins, historial),
  };
}

describe('AgregarAdministrador', () => {
  it('guarda el correo en minúsculas y deja historial', async () => {
    const { agregar, admins, historial } = armar();
    const r = await agregar.ejecutar({ correo: '  Ana.Lopez@Gmail.com ', carnet: '20230418' });
    expect(r.ok && r.value).toMatchObject({
      correo: 'ana.lopez@gmail.com',
      esDueno: false,
      vinculado: false,
    });
    expect(admins.lista).toHaveLength(2);
    expect(historial.entradas[0]).toEqual({
      accion: 'admin.agregar',
      eventoId: null,
      detalle: { correo: 'ana.lopez@gmail.com' },
    });
  });

  it.each([
    [{ correo: 'no-es-correo', carnet: '20230418' }, 'CORREO_INVALIDO'],
    [{ correo: 'a@gmail.com', carnet: '2023-0418' }, 'CARNET_INVALIDO'],
    [{ correo: 'DUENA@gmail.com', carnet: '20230418' }, 'CORREO_DUPLICADO'],
    [{ correo: 'b@gmail.com', carnet: '20200001' }, 'CARNET_DUPLICADO'],
  ])('rechaza %o con %s', async (entrada, error) => {
    const { agregar, historial } = armar();
    expect(await agregar.ejecutar(entrada)).toEqual({ ok: false, error });
    expect(historial.entradas).toHaveLength(0);
  });
});

describe('QuitarAdministrador', () => {
  it('quita a un admin y lo registra', async () => {
    const { agregar, quitar, admins, historial } = armar();
    const r = await agregar.ejecutar({ correo: 'b@gmail.com', carnet: '20230418' });
    if (!r.ok) throw new Error('setup');
    expect(await quitar.ejecutar(r.value.id)).toEqual({ ok: true, value: undefined });
    expect(admins.lista).toHaveLength(1);
    expect(historial.entradas.at(-1)?.accion).toBe('admin.quitar');
  });

  it('no deja quitar a un dueño ni a alguien que no existe', async () => {
    const { quitar } = armar();
    expect(await quitar.ejecutar('a1')).toEqual({ ok: false, error: 'ES_DUENO' });
    expect(await quitar.ejecutar('nope')).toEqual({ ok: false, error: 'NO_EXISTE' });
  });
});
