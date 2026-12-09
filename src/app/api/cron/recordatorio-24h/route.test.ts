import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const SECRETO = 'una-clave-larga-de-prueba-123456';

// Estos módulos son `server-only` y abren conexiones reales: se sustituyen por dobles.
const leerEnvServidor = vi.fn();
vi.mock('@/shared/config/env-servidor', () => ({ leerEnvServidor: () => leerEnvServidor() }));

const ejecutar = vi.fn();
vi.mock('@/server/contenedor-cron', () => ({
  crearRecordarCierresProximos: () => ({ ejecutar }),
}));

const { GET } = await import('./route');

function pedir(cabecera?: string) {
  return new NextRequest('https://love-roots-plum.vercel.app/api/cron/recordatorio-24h', {
    headers: cabecera ? { authorization: cabecera } : {},
  });
}

beforeEach(() => {
  leerEnvServidor.mockReset();
  ejecutar.mockReset();
  leerEnvServidor.mockReturnValue({ CRON_SECRET: SECRETO, SUPABASE_SECRET_KEY: 'sb_secret_x' });
  ejecutar.mockResolvedValue({ eventos: 1, enviados: 3, fallidos: 0, omitidos: 0, errores: 0 });
});

describe('GET /api/cron/recordatorio-24h', () => {
  it('con la clave correcta ejecuta el recordatorio y devuelve el resumen', async () => {
    const res = await GET(pedir(`Bearer ${SECRETO}`));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      eventos: 1,
      enviados: 3,
      fallidos: 0,
      omitidos: 0,
      errores: 0,
    });
    expect(ejecutar).toHaveBeenCalledOnce();
  });

  it('sin cabecera o con otra clave responde 401 y no envía nada', async () => {
    expect((await GET(pedir())).status).toBe(401);
    expect((await GET(pedir('Bearer otra-clave'))).status).toBe(401);
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it('sin secretos configurados falla cerrado (500) y no envía nada', async () => {
    leerEnvServidor.mockImplementation(() => {
      throw new Error('falta CRON_SECRET');
    });
    const res = await GET(pedir(`Bearer ${SECRETO}`));
    expect(res.status).toBe(500);
    expect(ejecutar).not.toHaveBeenCalled();
  });
});
