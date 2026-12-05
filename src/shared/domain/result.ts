/**
 * Result: representa "salió bien con un valor" o "falló con un error conocido".
 *
 * Por qué no usar throw para todo: los errores de negocio (carnet inválido, fase incorrecta)
 * son ESPERADOS y la UI tiene que mostrarlos. Con Result el compilador nos obliga a manejarlos,
 * y el tipo del error (normalmente un union de strings) documenta todos los casos posibles.
 * Los throw quedan solo para fallas inesperadas (Supabase caído, bug).
 */
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): { ok: true; value: T } => ({ ok: true, value });

/** `const E`: "err('X')" se tipa como el literal 'X' (no como string), igual con objetos. */
export const err = <const E>(error: E): { ok: false; error: E } => ({ ok: false, error });
