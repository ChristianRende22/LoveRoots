import { describe, expect, it } from 'vitest';
import { describirAccion } from './describir-accion';

describe('describirAccion', () => {
  it('arma frases legibles con el detalle', () => {
    expect(describirAccion('admin.agregar', { correo: 'a@gmail.com' })).toBe(
      'Agregó a a@gmail.com como admin',
    );
    expect(describirAccion('admin.hacer_dueno', { correo: 'a@gmail.com' })).toBe(
      'Hizo dueño a a@gmail.com',
    );
    expect(describirAccion('admin.quitar_dueno', { correo: 'a@gmail.com' })).toBe(
      'Volvió admin a a@gmail.com (ya no es dueño)',
    );
    expect(describirAccion('correo.recordatorio', { enviados: 3, fallidos: 0 })).toBe(
      'Recordó a pendientes (3 enviados, 0 fallidos)',
    );
    expect(describirAccion('correo.recordatorio_24h', { enviados: 3, fallidos: 1 })).toBe(
      'Recordatorio automático antes del cierre (3 enviados, 1 fallidos)',
    );
    expect(describirAccion('correo.registro_tardio', { enviados: 2, fallidos: 0 })).toBe(
      'Aviso automático de compañeros nuevos en el grupo (2 enviados, 0 fallidos)',
    );
    expect(describirAccion('exportar.csv', { tipo: 'detalle' })).toBe(
      'Exportó el CSV de detalle de evaluaciones',
    );
  });

  it('describe el liderazgo y la entrega del PDF (NUEVO-09)', () => {
    expect(describirAccion('lider.reclamar', { grupo: 4 })).toBe(
      'Un participante pidió ser líder del grupo 4',
    );
    expect(describirAccion('lider.ceder', { grupo: 4 })).toBe(
      'El líder del grupo 4 cedió el liderazgo a otro integrante',
    );
    expect(describirAccion('entrega.subir', { grupo: 4 })).toBe('El grupo 4 subió su PDF');
  });

  it('no rompe con detalle incompleto ni con acciones desconocidas', () => {
    expect(describirAccion('admin.quitar', {})).toBe('Quitó el acceso de ');
    expect(describirAccion('otra.cosa', {})).toBe('otra.cosa');
  });
});
