import { describe, expect, it } from 'vitest';
import {
  EntregaRepositoryEnMemoria,
  EventoRepositoryEnMemoria,
  eventoDePrueba,
} from '@/test/fakes';
import type { MiembroEquipo } from '../domain/entrega';
import { ConfirmarSubida, PrepararSubida, ReclamarLiderazgo } from './gestionar-entrega';

const ahora = new Date('2027-01-05T12:00:00Z');
const limite = new Date('2027-01-08T12:00:00Z');
const yo = (cambios: Partial<MiembroEquipo> = {}): MiembroEquipo => ({
  id: 'p1',
  grupoId: 'g1',
  nombre: 'Ana',
  soyYo: true,
  esLider: true,
  vinculado: true,
  ...cambios,
});
const pdf = (texto = '%PDF-1.7 contenido') => new TextEncoder().encode(texto);

function armar(miembro: MiembroEquipo | null, evento = {}) {
  const entregas = new EntregaRepositoryEnMemoria();
  entregas.equipoDePrueba = miembro ? [miembro] : [];
  const eventos = new EventoRepositoryEnMemoria([
    eventoDePrueba({ fase: 'registro', fechaLimitePdf: limite, ...evento }),
  ]);
  return { entregas, eventos };
}

describe('PrepararSubida', () => {
  it('el líder recibe una ruta dentro de la carpeta de su grupo', async () => {
    const { entregas, eventos } = armar(yo());
    const caso = new PrepararSubida(
      eventos,
      entregas,
      () => ahora,
      () => 'uuid-1',
    );
    expect(await caso.ejecutar('e1')).toEqual({
      ok: true,
      value: { ruta: 'e1/g1/uuid-1.pdf', token: 'token-de-prueba' },
    });
  });

  it('rechaza a quien no es líder', async () => {
    const { entregas, eventos } = armar(yo({ esLider: false }));
    const caso = new PrepararSubida(eventos, entregas, () => ahora);
    expect(await caso.ejecutar('e1')).toEqual({ ok: false, error: 'NO_ES_LIDER' });
  });

  it('rechaza si la fecha límite del PDF ya pasó o no hay fecha', async () => {
    const vencido = armar(yo());
    const tarde = new PrepararSubida(
      vencido.eventos,
      vencido.entregas,
      () => new Date('2027-01-09T00:00:00Z'),
    );
    expect(await tarde.ejecutar('e1')).toEqual({ ok: false, error: 'ENTREGA_CERRADA' });

    const sinFecha = armar(yo(), { fechaLimitePdf: null });
    const caso = new PrepararSubida(sinFecha.eventos, sinFecha.entregas, () => ahora);
    expect(await caso.ejecutar('e1')).toEqual({ ok: false, error: 'ENTREGA_CERRADA' });
  });

  it('rechaza a quien no participa en el evento', async () => {
    const { entregas, eventos } = armar(null);
    const caso = new PrepararSubida(eventos, entregas, () => ahora);
    expect(await caso.ejecutar('e1')).toEqual({ ok: false, error: 'NO_AUTORIZADO' });
  });
});

describe('ConfirmarSubida', () => {
  it('acepta un PDF y borra la versión anterior del bucket', async () => {
    const { entregas } = armar(yo());
    entregas.vigente = 'e1/g1/vieja.pdf';
    entregas.archivos.set('e1/g1/nueva.pdf', pdf());
    const r = await new ConfirmarSubida(entregas).ejecutar('e1', 'e1/g1/nueva.pdf', 'plan.pdf');
    expect(r.ok).toBe(true);
    expect(entregas.vigente).toBe('e1/g1/nueva.pdf');
    expect(entregas.borrados).toEqual(['e1/g1/vieja.pdf']);
  });

  it('rechaza un archivo que no es PDF aunque se llame .pdf y lo borra del bucket', async () => {
    const { entregas } = armar(yo());
    entregas.archivos.set('e1/g1/falso.pdf', new TextEncoder().encode('MZ programa'));
    const r = await new ConfirmarSubida(entregas).ejecutar('e1', 'e1/g1/falso.pdf', 'falso.pdf');
    expect(r).toEqual({ ok: false, error: 'NO_ES_PDF' });
    expect(entregas.borrados).toEqual(['e1/g1/falso.pdf']);
    expect(entregas.vigente).toBeNull();
  });

  it('rechaza más de 10 MB', async () => {
    const { entregas } = armar(yo());
    const grande = new Uint8Array(10 * 1024 * 1024 + 1);
    grande.set(pdf());
    entregas.archivos.set('e1/g1/grande.pdf', grande);
    const r = await new ConfirmarSubida(entregas).ejecutar('e1', 'e1/g1/grande.pdf', 'grande.pdf');
    expect(r).toEqual({ ok: false, error: 'ARCHIVO_INVALIDO' });
    expect(entregas.borrados).toContain('e1/g1/grande.pdf');
  });

  it('si la base rechaza (por ejemplo, entrega cerrada) borra el archivo huérfano', async () => {
    const { entregas } = armar(yo());
    entregas.archivos.set('e1/g1/n.pdf', pdf());
    entregas.errorAlRegistrar = 'ENTREGA_CERRADA';
    const r = await new ConfirmarSubida(entregas).ejecutar('e1', 'e1/g1/n.pdf', 'n.pdf');
    expect(r).toEqual({ ok: false, error: 'ENTREGA_CERRADA' });
    expect(entregas.borrados).toEqual(['e1/g1/n.pdf']);
  });

  it('avisa si el archivo no llegó al bucket', async () => {
    const { entregas } = armar(yo());
    const r = await new ConfirmarSubida(entregas).ejecutar('e1', 'e1/g1/nada.pdf', 'nada.pdf');
    expect(r).toEqual({ ok: false, error: 'ARCHIVO_NO_ENCONTRADO' });
  });
});

describe('ReclamarLiderazgo', () => {
  it('pasa el error de la base tal cual (YA_HAY_LIDER)', async () => {
    const { entregas } = armar(yo());
    entregas.errorAlReclamar = 'YA_HAY_LIDER';
    expect(await new ReclamarLiderazgo(entregas).ejecutar('e1')).toEqual({
      ok: false,
      error: 'YA_HAY_LIDER',
    });
  });
});
