import { describe, expect, it } from 'vitest';
import { EventoRepositoryEnMemoria, eventoDePrueba, HistorialEnMemoria } from '@/test/fakes';
import type {
  AvisoRegistroTardio,
  AvisosRegistroTardioRepository,
  Correo,
  EnviadorCorreo,
} from '../domain/correo';
import { AvisarRegistrosTardios } from './avisar-registros-tardios';

class ColaFalsa implements AvisosRegistroTardioRepository {
  vaciada = 0;
  constructor(private readonly avisos: AvisoRegistroTardio[]) {}
  async reclamar() {
    this.vaciada++;
    return this.avisos;
  }
}

class EnviadorFalso implements EnviadorCorreo {
  enviados: Correo[] = [];
  constructor(private readonly fallaPara: string[] = []) {}
  async enviar(c: Correo) {
    if (this.fallaPara.includes(c.para)) throw new Error('SMTP caído');
    this.enviados.push(c);
  }
}

const aviso = (
  eventoId: string,
  correo: string,
  nuevos: number,
  pendientes: number,
): AvisoRegistroTardio => ({
  eventoId,
  destinatario: { nombre: 'Ana López', correo, nuevos, pendientes },
});

const config = { urlApp: 'https://app.test', formatearFecha: () => '10 de enero' };

function armar(avisos: AvisoRegistroTardio[], fallaPara: string[] = []) {
  const eventos = new EventoRepositoryEnMemoria([
    eventoDePrueba({ id: 'e1', fase: 'evaluacion', fechaLimite: new Date('2027-01-11T05:59:00Z') }),
    eventoDePrueba({
      id: 'e2',
      nombre: 'Febrero 2027',
      fase: 'evaluacion',
      fechaLimite: new Date('2027-02-11T05:59:00Z'),
    }),
  ]);
  const cola = new ColaFalsa(avisos);
  const enviador = new EnviadorFalso(fallaPara);
  const historial = new HistorialEnMemoria();
  return {
    cola,
    enviador,
    historial,
    caso: new AvisarRegistrosTardios(cola, eventos, enviador, historial, config),
  };
}

describe('AvisarRegistrosTardios (NUEVO-07, momento 2)', () => {
  it('sin avisos en la cola no envía nada ni escribe en el historial', async () => {
    const { caso, enviador, historial } = armar([]);
    expect(await caso.ejecutar()).toEqual({ avisos: 0, enviados: 0, fallidos: 0, omitidos: 0 });
    expect(enviador.enviados).toEqual([]);
    expect(historial.entradas).toEqual([]);
  });

  it('manda un correo por persona con cuántos llegaron y cuántas evaluaciones le faltan', async () => {
    const { caso, enviador, cola } = armar([aviso('e1', 'ana@gmail.com', 2, 2)]);
    expect(await caso.ejecutar()).toEqual({ avisos: 1, enviados: 1, fallidos: 0, omitidos: 0 });
    expect(cola.vaciada).toBe(1);
    expect(enviador.enviados).toHaveLength(1);
    expect(enviador.enviados[0]?.para).toBe('ana@gmail.com');
    expect(enviador.enviados[0]?.texto).toContain('Se registraron 2 compañeros nuevos');
    expect(enviador.enviados[0]?.texto).toContain('10 de enero');
  });

  it('deja una sola entrada de historial por evento, no una por persona', async () => {
    const { caso, historial } = armar([
      aviso('e1', 'ana@gmail.com', 1, 1),
      aviso('e1', 'luis@gmail.com', 1, 1),
      aviso('e2', 'eva@gmail.com', 3, 3),
    ]);
    expect(await caso.ejecutar()).toEqual({ avisos: 3, enviados: 3, fallidos: 0, omitidos: 0 });
    expect(historial.entradas).toEqual([
      { accion: 'correo.registro_tardio', eventoId: 'e1', detalle: { enviados: 2, fallidos: 0 } },
      { accion: 'correo.registro_tardio', eventoId: 'e2', detalle: { enviados: 1, fallidos: 0 } },
    ]);
  });

  it('un correo que falla no detiene a los demás y se cuenta', async () => {
    const { caso, enviador, historial } = armar(
      [aviso('e1', 'ana@gmail.com', 1, 1), aviso('e1', 'luis@gmail.com', 1, 1)],
      ['ana@gmail.com'],
    );
    expect(await caso.ejecutar()).toEqual({ avisos: 2, enviados: 1, fallidos: 1, omitidos: 0 });
    expect(enviador.enviados.map((c) => c.para)).toEqual(['luis@gmail.com']);
    expect(historial.entradas[0]?.detalle).toEqual({ enviados: 1, fallidos: 1 });
  });

  it('un aviso de un evento que ya no existe se omite sin romper nada', async () => {
    const { caso, enviador, historial } = armar([
      aviso('borrado', 'ana@gmail.com', 1, 1),
      aviso('e1', 'luis@gmail.com', 1, 1),
    ]);
    expect(await caso.ejecutar()).toEqual({ avisos: 2, enviados: 1, fallidos: 0, omitidos: 1 });
    expect(enviador.enviados.map((c) => c.para)).toEqual(['luis@gmail.com']);
    expect(historial.entradas).toHaveLength(1);
  });
});
