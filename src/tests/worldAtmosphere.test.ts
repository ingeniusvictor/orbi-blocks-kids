import { describe, expect, it } from 'vitest';
import { MAX_FOG_ON_TABLE, getReadableFogDensity, softenLightColor } from '../features/builder/worlds/worldAtmosphere';

const hiddenByFog = (density: number, distance: number) => 1 - Math.exp(-((density * distance) ** 2));

describe('Ambiente de los mundos', () => {
  it('la niebla nunca esconde las piezas, ni en la esquina más lejana de las mesas grandes', () => {
    for (const [columns, rows, distance] of [[12, 12, 16], [32, 24, 38], [40, 28, 48], [48, 32, 55]]) {
      const density = getReadableFogDensity(0.025, distance, columns, rows);
      const farthest = distance + Math.hypot(columns, rows) / 2;
      expect(hiddenByFog(density, farthest)).toBeLessThanOrEqual(MAX_FOG_ON_TABLE + 1e-9);
    }
  });

  it('respeta la niebla diseñada cuando ya es suave', () => {
    expect(getReadableFogDensity(0.002, 38, 32, 24)).toBe(0.002);
  });

  it('la luz del mundo tiñe sin dominar: ningún canal de color se apaga', () => {
    for (const color of [0xef4444, 0x22c55e, 0x0ea5e9, 0x000000]) {
      const soft = softenLightColor(color);
      for (const shift of [16, 8, 0]) expect((soft >> shift) & 0xff).toBeGreaterThanOrEqual(190);
    }
    expect(softenLightColor(0xffffff)).toBe(0xffffff);
  });
});
