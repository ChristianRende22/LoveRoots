import { describe, expect, it } from 'vitest';
import { detectarNavegadorInterno } from './navegador-interno';

describe('detectarNavegadorInterno', () => {
  it('detecta Instagram en iPhone', () => {
    const ua =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 307.0.0.34.111';
    expect(detectarNavegadorInterno(ua)).toBe('Instagram');
  });

  it('detecta el WebView genérico de Android', () => {
    const ua =
      'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/UQ1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36';
    expect(detectarNavegadorInterno(ua)).toBe('una app');
  });

  it('no molesta a Chrome ni a Safari normales', () => {
    expect(
      detectarNavegadorInterno(
        'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
      ),
    ).toBeNull();
    expect(
      detectarNavegadorInterno(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
      ),
    ).toBeNull();
  });
});
