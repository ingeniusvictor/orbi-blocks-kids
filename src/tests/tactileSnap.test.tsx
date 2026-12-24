import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as THREE from 'three';
import WorkstationView from '../features/builder/WorkstationView';
import { DROP_HEIGHT, FALL_TIME, getLevelDelays, getSnapPose, SETTLE_TIME, SnapMotion } from '../features/builder/engine/snapMotion';
import { fitSunToTable, SUN_DIRECTION } from '../features/builder/engine/tableSun';
import { giveToyShine, ROOM_FILL_LIGHT, ToyRoom } from '../features/builder/engine/toyShine';
import { findVehicles } from '../features/livingBuilds/vehicleAssembly';
import { getProjects } from '../shared/persistence/indexedDb';
import { getSnapPitch, limitLevel, soundManager } from '../shared/audio/SoundManager';

// Sin cambiar lo que hace: sirve para saber qué piezas tiene abierto el taller
vi.mock('../features/livingBuilds/vehicleAssembly', { spy: true });

const REST = 0.5;
const makePiece = () => {
  const piece = new THREE.Group();
  piece.userData.bodyHeight = REST;
  const body = new THREE.Group();
  body.position.y = REST;
  piece.add(body);
  return piece;
};
const expectAtRest = (piece: THREE.Group) => {
  expect(piece.children[0].position.y).toBe(REST);
  expect(piece.scale.toArray()).toEqual([1, 1, 1]);
};

describe('Caída y asiento', () => {
  it('empieza arriba, toca justo a tiempo y termina exacta', () => {
    expect(getSnapPose(0).lift).toBe(DROP_HEIGHT);
    expect(getSnapPose(FALL_TIME).lift).toBe(0);
    expect(getSnapPose(FALL_TIME + SETTLE_TIME)).toEqual({ lift: 0, squash: 0 });
    for (let t = 0; t < 1; t += 0.005) expect(getSnapPose(t).lift).toBeGreaterThanOrEqual(0);
  });

  it('suena una sola vez, al tocar, y deja el dibujo en su sitio', () => {
    const piece = makePiece();
    const land = vi.fn();
    const motion = new SnapMotion(() => piece);
    motion.start('a', 0, land);
    expect(piece.children[0].position.y).toBe(REST + DROP_HEIGHT);
    motion.update(0.03);
    expect(land).not.toHaveBeenCalled();
    for (let i = 0; i < 20; i++) motion.update(0.03);
    expect(land).toHaveBeenCalledTimes(1);
    expectAtRest(piece);
    expect(motion.update(0.03)).toBe(false);
  });

  it('si el dibujo se rehace a media caída, el nuevo también termina exacto', () => {
    let piece = makePiece();
    const motion = new SnapMotion(() => piece);
    motion.start('a');
    motion.update(0.03);
    piece = makePiece();
    motion.update(0.03);
    expect(piece.children[0].position.y).toBeGreaterThan(REST);
    motion.finish();
    expectAtRest(piece);
  });

  it('un tirón del dispositivo no se salta la caída', () => {
    const piece = makePiece();
    const motion = new SnapMotion(() => piece);
    motion.start('a');
    motion.update(2);
    expect(piece.children[0].position.y).toBeGreaterThan(REST);
  });

  it('un conjunto se arma de abajo hacia arriba sin hacer esperar', () => {
    const delays = getLevelDelays([2, 0, 1, 0]);
    expect(delays[1]).toBe(0);
    expect(delays[3]).toBe(0);
    expect(delays[2]).toBeGreaterThan(0);
    expect(delays[0]).toBeGreaterThan(delays[2]);
    expect(Math.max(...getLevelDelays(Array.from({ length: 60 }, (_, i) => i)))).toBeLessThanOrEqual(0.4);
  });
});

describe('Sonido de encaje', () => {
  let bodies: number[];
  let clicks: number;
  let clock: number;
  beforeEach(() => {
    bodies = [];
    clicks = 0;
    clock = 0;
    const param = () => ({ value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} });
    const node = (extra: object) => ({ connect: () => {}, start: () => {}, stop: () => {}, ...extra });
    (soundManager as any).ctx = {
      state: 'running', sampleRate: 1000, destination: {},
      get currentTime() { return clock; },
      createBuffer: (_: number, length: number, sampleRate: number) => ({ sampleRate, getChannelData: () => new Float32Array(length) }),
      createBufferSource: () => { clicks++; return node({}); },
      createBiquadFilter: () => node({ frequency: param(), Q: param() }),
      createGain: () => node({ gain: param() }),
      createOscillator: () => node({ frequency: { ...param(), exponentialRampToValueAtTime: (f: number) => bodies.push(f) } })
    };
    soundManager.setSoundEnabled(true);
  });
  afterEach(() => {
    (soundManager as any).ctx = null;
    (soundManager as any).click = null;
    (soundManager as any).voiceEnds = [];
  });

  it('las piezas grandes suenan más graves y las torres suben', () => {
    expect(getSnapPitch({ cells: 8, level: 0 })).toBeLessThan(getSnapPitch({ cells: 1, level: 0 }));
    expect(getSnapPitch({ cells: 4, level: 2 })).toBeGreaterThan(getSnapPitch({ cells: 4, level: 1 }));
    expect(getSnapPitch({ cells: 1, level: 200 })).toBeLessThan(1000);
  });

  it('nunca repite el tono anterior', () => {
    for (let i = 0; i < 40; i++) {
      clock += 1;
      soundManager.playSnap({ cells: 4, level: 0 });
    }
    expect(bodies).toHaveLength(40);
    bodies.slice(1).forEach((f, i) => expect(f).not.toBe(bodies[i]));
  });

  it('no suma más de ocho a la vez y calla con los efectos apagados', () => {
    for (let i = 0; i < 20; i++) soundManager.playSnap();
    expect(bodies).toHaveLength(8);
    clock = 5;
    soundManager.setSoundEnabled(false);
    soundManager.playSnap();
    expect(bodies).toHaveLength(8);
    expect(clicks).toBe(16);
    soundManager.setSoundEnabled(true);
  });

  it('el techo no cambia los sonidos normales y nunca pasa de 0.8', () => {
    [-0.5, -0.1, 0, 0.24, 0.5].forEach(level => expect(limitLevel(level)).toBe(level));
    [0.6, 1, 3].forEach(level => {
      expect(limitLevel(level)).toBeLessThanOrEqual(0.8);
      expect(limitLevel(-level)).toBe(-limitLevel(level));
    });
  });
});

describe('Brillo sin cambiar el color', () => {
  it('three.js conserva la línea que se quita; si cambia, los colores se lavarían', () => {
    expect(THREE.ShaderChunk.lights_fragment_maps).toContain(ROOM_FILL_LIGHT);
    const shader = { fragmentShader: '#include <lights_fragment_maps>' };
    const material = new THREE.MeshStandardMaterial({ color: 0xff3355 });
    giveToyShine(new THREE.Mesh(new THREE.BoxGeometry(), material), new ToyRoom(new THREE.Texture()));
    material.onBeforeCompile(shader as any, null as any);
    expect(shader.fragmentShader).not.toContain(ROOM_FILL_LIGHT);
    expect(shader.fragmentShader).toContain('getIBLRadiance');
    expect(material.color.getHex()).toBe(0xff3355);
  });

  it('la luz queda del lado de quien mira, también desde arriba', () => {
    const room = new ToyRoom(new THREE.Texture());
    const material = new THREE.MeshStandardMaterial();
    giveToyShine(new THREE.Mesh(new THREE.BoxGeometry(), material), room);
    const camera = new THREE.PerspectiveCamera();
    ([[0, 8, 10, 0], [10, 8, 0, Math.PI / 2], [-10, 8, 0, -Math.PI / 2], [0, 20, 0.001, 0]] as const).forEach(([x, y, z, yaw]) => {
      camera.position.set(x, y, z);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      room.follow(camera);
      expect(material.envMapRotation.y).toBeCloseTo(yaw, 5);
    });
  });
});

describe('Sombra en toda la mesa', () => {
  it.each([[24, 16], [32, 24], [48, 32]])('en una mesa de %i x %i cubre las esquinas sin mover la luz', (columns, rows) => {
    const sun = new THREE.DirectionalLight();
    fitSunToTable(sun, columns, rows);
    sun.shadow.updateMatrices(sun);
    for (const x of [-columns / 2, columns / 2]) for (const z of [-rows / 2, rows / 2]) for (const y of [0, 6]) {
      const seen = new THREE.Vector3(x, y, z).applyMatrix4(sun.shadow.matrix);
      seen.toArray().forEach(v => { expect(v).toBeGreaterThanOrEqual(-1e-6); expect(v).toBeLessThanOrEqual(1 + 1e-6); });
    }
    expect(sun.position.clone().normalize().distanceTo(SUN_DIRECTION)).toBeCloseTo(0);
  });
});

describe('En el taller', () => {
  afterEach(() => vi.restoreAllMocks());

  it('con movimiento reducido suena al poner; deshacer y volver a abrir no suenan', async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: () => {}, removeEventListener: () => {} });
    const snap = vi.spyOn(soundManager, 'playSnap').mockImplementation(() => {});
    const { unmount } = render(<WorkstationView projectId={null} onBack={() => {}} initialLevel="little" />);
    expect(snap).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Bloque cuadrado'));
    fireEvent.click(screen.getByLabelText('Poner la pieza'));
    expect(snap.mock.calls).toEqual([[{ cells: 4, level: 0 }]]);
    fireEvent.click(screen.getAllByLabelText('Deshacer')[0]);
    expect(screen.getAllByLabelText('Deshacer')[0]).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByLabelText('Bloque largo'));
    fireEvent.click(screen.getByLabelText('Poner la pieza'));
    expect(snap).toHaveBeenCalledTimes(2);

    unmount();
    const [saved] = await getProjects();
    expect(saved.blocks).toHaveLength(1);
    render(<WorkstationView projectId={saved.projectId} onBack={() => {}} initialLevel="little" />);
    await waitFor(() => expect(vi.mocked(findVehicles).mock.lastCall?.[0]).toHaveLength(1));
    expect(snap).toHaveBeenCalledTimes(2);
  });
});
