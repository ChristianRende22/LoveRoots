import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const SECRETO = 'una-clave-larga-de-prueba-123456';

// Estos módulos son `server-only` y abren conexiones reales: se sustituyen por dobles.
const leerEnvServidor = vi.fn();
vi.mock('@/shared/config/env-servidor', () => ({ leerEnvServidor: () => leerEnvServidor() }));

const recordarCierres = vi.fn();
const avisarRegistrosTardios = vi.fn();
vi.mock('@/server/contenedor-cron', () => ({
  crearTareasDeAvisos: () => ({
    recordarCierres: { ejecutar: recordarCierres },
    avisarRegistrosTardios: { ejecutar: avisarRegistrosTardios },
  }),
}));

const { GET } = await import('./route');

const resumenCierres = { eventos: 1, enviados: 3, fallidos: 0, omitidos: 0, errores: 0 };
const resumenRegistros = { avisos: 2, enviados: 2, fallidos: 0, omitidos: 0 };

function pedir(cabecera?: string) {
  return new NextRequest('https://love-roots-plum.vercel.app/api/cron/avisos', {
    headers: cabecera ? { authorization: cabecera } : {},
  });
}

beforeEach(() => {
  leerEnvServidor.mockReset();
  recordarCierres.mockReset();
  avisarRegistrosTardios.mockReset();
  leerEnvServidor.mockReturnValue({ CRON_SECRET: SECRETO, SUPABASE_SECRET_KEY: 'sb_secret_x' });
  recordarCierres.mockResolvedValue(resumenCierres);
  avisarRegistrosTardios.mockResolvedValue(resumenRegistros);
});

describe('GET /api/cron/avisos', () => {
  it('con la clave correcta corre las dos tareas y devuelve el resumen de cada una', async () => {
    const res = await GET(pedir(`Bearer ${SECRETO}`));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      cierres: resumenCierres,
      registrosTardios: resumenRegistros,
    });
    expect(recordarCierres).toHaveBeenCalledOnce();
    expect(avisarRegistrosTardios).toHaveBeenCalledOnce();
  });

  it('sin cabecera o con otra clave responde 401 y no envía nada', async () => {
    expect((await GET(pedir())).status).toBe(401);
    expect((await GET(pedir('Bearer otra-clave'))).status).toBe(401);
    expect(recordarCierres).not.toHaveBeenCalled();
    expect(avisarRegistrosTardios).not.toHaveBeenCalled();
  });

  it('sin secretos configurados falla cerrado (500) y no envía nada', async () => {
    leerEnvServidor.mockImplementation(() => {
      throw new Error('falta CRON_SECRET');
    });
    const res = await GET(pedir(`Bearer ${SECRETO}`));
    expect(res.status).toBe(500);
    expect(recordarCierres).not.toHaveBeenCalled();
    expect(avisarRegistrosTardios).not.toHaveBeenCalled();
  });

  it('si una tarea falla, la otra igual corre, y la respuesta es 500 para que se note', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {});
    recordarCierres.mockRejectedValue(new Error('base caída'));
    const res = await GET(pedir(`Bearer ${SECRETO}`));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      cierres: { error: 'base caída' },
      registrosTardios: resumenRegistros,
    });
    expect(avisarRegistrosTardios).toHaveBeenCalledOnce();
    consola.mockRestore();
  });
});
