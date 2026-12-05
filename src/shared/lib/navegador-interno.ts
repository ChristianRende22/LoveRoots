/**
 * RF-01: Google bloquea el login dentro de navegadores internos de apps ("disallowed_useragent").
 * Si el link se abre desde Instagram o similares, pedimos abrirlo en Chrome o Safari.
 * Detección por User-Agent: no es perfecta, pero cubre los casos comunes del público (Instagram).
 */
const PATRONES: readonly [RegExp, string][] = [
  [/Instagram/i, 'Instagram'],
  [/FBAN|FBAV|FB_IAB|FBIOS/i, 'Facebook'],
  [/musical_ly|BytedanceWebview|TikTok/i, 'TikTok'],
  [/\bLine\//i, 'LINE'],
  [/Snapchat/i, 'Snapchat'],
  [/LinkedInApp/i, 'LinkedIn'],
  [/\bwv\)/i, 'una app'], // WebView genérico de Android
];

/** Devuelve el nombre de la app si el UA es de un navegador interno, o null. */
export function detectarNavegadorInterno(userAgent: string): string | null {
  for (const [patron, app] of PATRONES) if (patron.test(userAgent)) return app;
  return null;
}
