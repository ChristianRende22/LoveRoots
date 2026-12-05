import { describe, expect, it } from 'vitest';
import { filtrarParticipantes, type ParticipanteAdmin } from './gestion-participantes';

const base = { vinculado: false, esLider: false, tieneEnvios: false };
const lista: ParticipanteAdmin[] = [
  { ...base, id: '1', carnet: '20230418', nombre: 'José Peña', grupo: 1 },
  { ...base, id: '2', carnet: '20230112', nombre: 'Camila Rojas', grupo: 2 },
  { ...base, id: '3', carnet: '20229999', nombre: 'Ana Josefina Ruiz', grupo: 2 },
];

describe('filtrarParticipantes', () => {
  it('busca por nombre sin importar tildes ni mayúsculas', () => {
    expect(filtrarParticipantes(lista, 'JOSE', null).map((p) => p.id)).toEqual(['1', '3']);
    expect(filtrarParticipantes(lista, 'pena', null).map((p) => p.id)).toEqual(['1']);
  });

  it('busca por parte del carnet', () => {
    expect(filtrarParticipantes(lista, '2023', null).map((p) => p.id)).toEqual(['1', '2']);
  });

  it('combina búsqueda y grupo; texto vacío devuelve todo el grupo', () => {
    expect(filtrarParticipantes(lista, 'jose', 2).map((p) => p.id)).toEqual(['3']);
    expect(filtrarParticipantes(lista, '  ', 2)).toHaveLength(2);
  });
});
