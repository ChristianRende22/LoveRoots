/** Une clases condicionales: cn('a', falso && 'b', 'c') -> 'a c'. Sin dependencias extra. */
export function cn(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(' ');
}
