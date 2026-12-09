import { describe, expect, it } from 'vitest';
import { EventoRepositoryEnMemoria, eventoDePrueba, HistorialEnMemoria } from '@/test/fakes';
import type {
  Correo,
  Destinatario,
  DestinatariosRepository,
  EnviadorCorreo,
} from '../domain/correo';
import {
  NotificarAperturaEvaluacion,
  RecordarCierre24h,
  RecordarPendientes,
} from './enviar-avisos';

class EnviadorFalso implements EnviadorCorreo {
  enviados: Correo[] = [];
  constructor(private readonly fallaPara: string[] = []) {}
  async enviar(c: Correo) {
    if (this.fallaPara.includes(c.para)) throw new Error('SMTP caído');
    this.enviados.push(c);
  }
}

class DestinatariosFalsos implements DestinatariosRepository {
  pedidos: boolean[] = [];
  constructor(private readonly lista: Destinatario[]) {}
  async listar(_eventoId: string, soloPendientes: boolean) {
    this.pedidos.push(soloPendientes);
    return soloPendientes ? this.lista.filter((d) => d.pendientes > 0) : this.lista;
  }
}

const lista: Destinatario[] = [
  { nombre: 'Ana López', correo: 'ana@gmail.com', pendientes: 0 },
  { nombre: 'Luis Méndez', correo: 'luis@gmail.com', pendientes: 2 },
];
const config = { urlApp: 'https://app.test', formatearFecha: () => '10 de enero' };

function armar(fase: 'evaluacion' | 'registro' = 'evaluacion', fallaPara: string[] = []) {
  const eventos = new EventoRepositoryEnMemoria([
    eventoDePrueba({ fase, fechaLimite: new Date('2027-01-11T05:59:00Z') }),
  ]);
  const destinatarios = new DestinatariosFalsos(lista);
  const enviador = new EnviadorFalso(fallaPara);
  const historial = new HistorialEnMemoria();
  const deps = [eventos, destinatarios, enviador, historial, config] as const;
  return {
    destinatarios,
    enviador,
    historial,
    apertura: new NotificarAperturaEvaluacion(...deps),
    recordar: new RecordarPendientes(...deps),
    cierre24h: new RecordarCierre24h(...deps),
  };
}

describe('Avisos por correo', () => {
  it('apertura: escribe a todos los registrados y lo deja en el historial', async () => {
    const { apertura, enviador, historial, destinatarios } = armar();
    expect(await apertura.ejecutar('e1')).toEqual({
      ok: true,
      value: { enviados: 2, fallidos: 0 },
    });
    expect(destinatarios.pedidos).toEqual([false]);
    expect(enviador.enviados.map((c) => c.para)).toEqual(['ana@gmail.com', 'luis@gmail.com']);
    expect(historial.entradas[0]).toEqual({
      accion: 'correo.apertura',
      eventoId: 'e1',
      detalle: { enviados: 2, fallidos: 0 },
    });
  });

  it('recordatorio: solo a pendientes y con su conteo en el asunto', async () => {
    const { recordar, enviador } = armar();
    expect(await recordar.ejecutar('e1')).toEqual({
      ok: true,
      value: { enviados: 1, fallidos: 0 },
    });
    expect(enviador.enviados[0]?.asunto).toBe('Te faltan 2 evaluaciones: Enero 2027');
  });

  it('recordatorio de 24 h: solo a pendientes y se registra aparte del botón manual', async () => {
    const { cierre24h, enviador, historial, destinatarios } = armar();
    expect(await cierre24h.ejecutar('e1')).toEqual({
      ok: true,
      value: { enviados: 1, fallidos: 0 },
    });
    expect(destinatarios.pedidos).toEqual([true]);
    expect(enviador.enviados.map((c) => c.para)).toEqual(['luis@gmail.com']);
    expect(historial.entradas[0]).toEqual({
      accion: 'correo.recordatorio_24h',
      eventoId: 'e1',
      detalle: { enviados: 1, fallidos: 0 },
    });
  });

  it('un correo que falla no detiene a los demás', async () => {
    const { apertura, enviador } = armar('evaluacion', ['ana@gmail.com']);
    expect(await apertura.ejecutar('e1')).toEqual({
      ok: true,
      value: { enviados: 1, fallidos: 1 },
    });
    expect(enviador.enviados).toHaveLength(1);
  });

  it('no envía nada si el evento no está en Evaluación o no existe', async () => {
    const { recordar, enviador } = armar('registro');
    expect(await recordar.ejecutar('e1')).toEqual({ ok: false, error: 'EVENTO_NO_EN_EVALUACION' });
    expect(await recordar.ejecutar('nope')).toEqual({ ok: false, error: 'EVENTO_NO_EXISTE' });
    expect(enviador.enviados).toHaveLength(0);
  });
});
