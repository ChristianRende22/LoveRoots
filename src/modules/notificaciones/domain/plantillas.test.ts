import { describe, expect, it } from 'vitest';
import {
  correoApertura,
  correoNuevosCompaneros,
  correoRecordatorio,
  escaparHtml,
} from './plantillas';

const datos = {
  nombreEvento: 'Enero 2027',
  fechaLimite: 'domingo, 10 de enero, 23:59 h',
  urlApp: 'https://app.test',
};
const ana = { nombre: 'Ana López', correo: 'ana@gmail.com', pendientes: 3 };

describe('plantillas de correo', () => {
  it('escapa HTML para que un nombre no pueda inyectar etiquetas', () => {
    expect(escaparHtml(`<img src=x onerror="a">&'`)).toBe(
      '&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;',
    );
    const c = correoApertura(
      { ...ana, nombre: '<b>Ana</b>' },
      { ...datos, nombreEvento: '<script>' },
    );
    expect(c.html).not.toContain('<script>');
    expect(c.html).not.toContain('<b>Ana');
    expect(c.html).toContain('&lt;script&gt;');
  });

  it('apertura: saluda por el primer nombre, incluye fecha y enlace, y trae versión texto', () => {
    const c = correoApertura(ana, datos);
    expect(c.para).toBe('ana@gmail.com');
    expect(c.asunto).toBe('Ya puedes evaluar a tu grupo: Enero 2027');
    expect(c.texto).toContain('Hola Ana,');
    expect(c.texto).toContain('10 de enero');
    expect(c.html).toContain('href="https://app.test"');
  });

  it('recordatorio: singular y plural correctos', () => {
    expect(correoRecordatorio({ ...ana, pendientes: 1 }, datos).asunto).toBe(
      'Te falta 1 evaluación: Enero 2027',
    );
    expect(correoRecordatorio(ana, datos).asunto).toBe('Te faltan 3 evaluaciones: Enero 2027');
  });

  it('nuevos compañeros: singular y plural, qué le falta y enlace', () => {
    const uno = correoNuevosCompaneros({ ...ana, nuevos: 1, pendientes: 1 }, datos);
    expect(uno.asunto).toBe('Llegó un compañero nuevo a tu grupo: Enero 2027');
    expect(uno.texto).toContain('Se registró 1 compañero nuevo');
    expect(uno.texto).toContain('te falta 1 evaluación');

    const varios = correoNuevosCompaneros({ ...ana, nuevos: 3, pendientes: 3 }, datos);
    expect(varios.asunto).toBe('Llegaron compañeros nuevos a tu grupo: Enero 2027');
    expect(varios.texto).toContain('Se registraron 3 compañeros nuevos');
    expect(varios.texto).toContain('te faltan 3 evaluaciones');
    expect(varios.texto).toContain('10 de enero');
    expect(varios.html).toContain('href="https://app.test"');
  });

  it('nuevos compañeros: escapa el nombre del evento', () => {
    const c = correoNuevosCompaneros(
      { ...ana, nuevos: 1, pendientes: 1 },
      {
        ...datos,
        nombreEvento: '<script>',
      },
    );
    expect(c.html).not.toContain('<script>');
    expect(c.html).toContain('&lt;script&gt;');
  });
});
