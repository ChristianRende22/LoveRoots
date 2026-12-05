import { err, ok, type Result } from '@/shared/domain/result';

export type ErrorCarnet = 'CARNET_VACIO' | 'CARNET_FORMATO_INVALIDO';

/**
 * Value Object: Carnet.
 *
 * Smell que evita: "Primitive Obsession". Si el carnet fuera un string suelto, la regla
 * "exactamente 8 dígitos" terminaría copiada en el form, en la importación y en el server action.
 * Con un Value Object la regla vive en UN lugar: si tienes un Carnet, ya es válido.
 *
 * El constructor es privado: la única forma de obtener uno es Carnet.crear(), que valida.
 */
export class Carnet {
  private static readonly FORMATO = /^\d{8}$/;

  private constructor(readonly valor: string) {}

  static crear(entrada: string): Result<Carnet, ErrorCarnet> {
    // Solo quitamos espacios de los extremos (típico al copiar y pegar).
    // NO quitamos guiones ni letras: el spec (RF-05) dice que eso es inválido, no "corregible".
    const limpio = entrada.trim();
    if (limpio.length === 0) return err('CARNET_VACIO');
    if (!Carnet.FORMATO.test(limpio)) return err('CARNET_FORMATO_INVALIDO');
    return ok(new Carnet(limpio));
  }

  equals(otro: Carnet): boolean {
    return this.valor === otro.valor;
  }

  toString(): string {
    return this.valor;
  }
}
