import { describe, expect, it } from 'vitest';
import { AdministradoresEnMemoria, HistorialEnMemoria } from '@/test/fakes';
import {
  AgregarAdministrador,
  CambiarRolDueno,
  QuitarAdministrador,
} from './gestionar-administradores';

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
    cambiarRol: new CambiarRolDueno(admins, historial),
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

describe('CambiarRolDueno', () => {
  async function conAdmin() {
    const base = armar();
    const r = await base.agregar.ejecutar({ correo: 'b@gmail.com', carnet: '20230418' });
    if (!r.ok) throw new Error('setup');
    base.historial.entradas.length = 0;
    return { ...base, adminId: r.value.id };
  }

  it('hace dueño a un admin y lo registra en el historial', async () => {
    const { cambiarRol, admins, historial, adminId } = await conAdmin();
    const r = await cambiarRol.ejecutar({ id: adminId, esDueno: true });
    expect(r.ok && r.value).toMatchObject({ correo: 'b@gmail.com', esDueno: true });
    expect(admins.lista.filter((a) => a.esDueno)).toHaveLength(2);
    expect(historial.entradas).toEqual([
      { accion: 'admin.hacer_dueno', eventoId: null, detalle: { correo: 'b@gmail.com' } },
    ]);
  });

  it('vuelve admin a un dueño si queda otro dueño', async () => {
    const { cambiarRol, admins, historial, adminId } = await conAdmin();
    await cambiarRol.ejecutar({ id: adminId, esDueno: true });
    const r = await cambiarRol.ejecutar({ id: 'a1', esDueno: false });
    expect(r.ok).toBe(true);
    expect(admins.lista.find((a) => a.id === 'a1')?.esDueno).toBe(false);
    expect(historial.entradas.at(-1)).toEqual({
      accion: 'admin.quitar_dueno',
      eventoId: null,
      detalle: { correo: 'duena@gmail.com' },
    });
  });

  it('nunca deja la app sin dueños', async () => {
    const { cambiarRol, admins, historial } = await conAdmin();
    expect(await cambiarRol.ejecutar({ id: 'a1', esDueno: false })).toEqual({
      ok: false,
      error: 'ULTIMO_DUENO',
    });
    expect(admins.lista.find((a) => a.id === 'a1')?.esDueno).toBe(true);
    expect(historial.entradas).toHaveLength(0);
  });

  it('respeta la respuesta de la base si otro dueño cambió algo al mismo tiempo', async () => {
    const { cambiarRol, admins, historial, adminId } = await conAdmin();
    await cambiarRol.ejecutar({ id: adminId, esDueno: true });
    historial.entradas.length = 0;
    // Simula la carrera: la base ya no tiene al otro dueño cuando llega la RPC.
    admins.cambiarRolDueno = async () => ({ ok: false, error: 'ULTIMO_DUENO' });
    expect(await cambiarRol.ejecutar({ id: 'a1', esDueno: false })).toEqual({
      ok: false,
      error: 'ULTIMO_DUENO',
    });
    expect(historial.entradas).toHaveLength(0);
  });

  it('avisa si no existe o si ya tiene ese rol', async () => {
    const { cambiarRol, adminId } = await conAdmin();
    expect(await cambiarRol.ejecutar({ id: 'nope', esDueno: true })).toEqual({
      ok: false,
      error: 'NO_EXISTE',
    });
    expect(await cambiarRol.ejecutar({ id: 'a1', esDueno: true })).toEqual({
      ok: false,
      error: 'SIN_CAMBIO',
    });
    expect(await cambiarRol.ejecutar({ id: adminId, esDueno: false })).toEqual({
      ok: false,
      error: 'SIN_CAMBIO',
    });
  });
});
