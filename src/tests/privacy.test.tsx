import { readFileSync } from 'fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AdultsView from '../features/adults/AdultsView';
import { PRIVACY_PAGE, readPolicy } from '../features/adults/PrivacyPanel';

const page = readFileSync(`public${PRIVACY_PAGE}`, 'utf8');

describe('política de privacidad', () => {
  beforeEach(() => { vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} })); });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it('nombra al responsable, da un correo y está en los dos idiomas', () => {
    const shown = new DOMParser().parseFromString(page, 'text/html');
    for (const id of ['politica', 'policy']) {
      const text = shown.getElementById(id)!.textContent!;
      expect(text).toContain('ORBI Ecosystem SpA');
      expect(text).toContain('ORBI Blocks Kids');
      expect(text).toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    }
  });

  it('no trae guiones, imágenes ni direcciones de otras páginas', () => {
    expect(page).not.toMatch(/<script|<img|<iframe|https?:\/\//);
  });

  it('dice la verdad sobre los permisos de la app', () => {
    expect(readFileSync('android/AndroidManifest.template.xml', 'utf8')).not.toContain('uses-permission');
  });

  it('se lee dentro del juego, en la zona de adultos', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(page)));
    render(<AdultsView onBack={() => {}} />);
    fireEvent.click(screen.getByText('Política de privacidad'));
    expect(await screen.findByText('Qué se guarda y dónde')).toBeTruthy();
    // Solo la versión en español
    expect(screen.queryByText('ORBI Blocks Kids privacy policy')).toBeNull();
    fireEvent.click(screen.getByText('Cerrar'));
    expect(screen.queryByText('Qué se guarda y dónde')).toBeNull();
    expect(readPolicy('<p>otra página</p>')).toBeNull();
  });

  it('si no se puede abrir, dice dónde encontrarla', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('sin red'); }));
    render(<AdultsView onBack={() => {}} />);
    fireEvent.click(screen.getByText('Política de privacidad'));
    expect(await screen.findByText(/orbi-blocks-kids\.vercel\.app\/privacidad/)).toBeTruthy();
  });
});
