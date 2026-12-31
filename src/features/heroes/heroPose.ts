/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Los movimientos de los héroes, escritos una sola vez para todos. Una pose dice hacia dónde apunta
 * cada hueso, no cuánto gira: así cada modelo llega a la misma postura aunque se haya esculpido en
 * otra. `x` es su izquierda, `y` arriba y `z` adelante.
 */

export type Vec = [number, number, number];

export interface Pose {
  /** Inclinación del cuerpo, el pecho y la cabeza: adelante, giro y ladeo, en radianes. */
  hips: Vec;
  chest: Vec;
  head: Vec;
  /** Brazos respecto del pecho, y piernas respecto de las caderas. */
  upperArmR: Vec; foreArmR: Vec; upperArmL: Vec; foreArmL: Vec;
  thighR: Vec; shinR: Vec; thighL: Vec; shinL: Vec;
  /** 1 deja los brazos o las piernas como se esculpieron. */
  ownArms: number;
  ownLegs: number;
  /** Cuánto se abren las alas (negativo: se pliegan hacia atrás). */
  wings: number;
  /** Cuánto baja al agacharse o sube al saltar, en alturas del héroe. */
  lift: number;
  /** Fuego en manos y pies, de 0 a 1. */
  hands: number;
  feet: number;
}

const mirror = ([x, y, z]: Vec): Vec => [-x, y, z];

export const STANDING: Pose = {
  hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
  upperArmR: [-0.5, -1, 0.05], foreArmR: [-0.28, -1, 0.35], upperArmL: [0.5, -1, 0.05], foreArmL: [0.28, -1, 0.35],
  thighR: [-0.28, -1, 0.08], shinR: [-0.16, -1, -0.04], thighL: [0.28, -1, 0.08], shinL: [0.16, -1, -0.04],
  ownArms: 0, ownLegs: 1, wings: 0, lift: 0, hands: 0, feet: 0
};

const pose = (changes: Partial<Pose>): Pose => ({ ...STANDING, ...changes });
const both = (upper: Vec, fore: Vec): Partial<Pose> => ({ upperArmL: upper, foreArmL: fore, upperArmR: mirror(upper), foreArmR: mirror(fore) });
const legs = (thigh: Vec, shin: Vec): Partial<Pose> => ({ thighL: thigh, shinL: shin, thighR: mirror(thigh), shinR: mirror(shin), ownLegs: 0 });
const wave = (t: number, perSecond: number, shift = 0) => Math.sin((t * perSecond + shift) * Math.PI * 2);
const smooth = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };

export type MotionName =
  | 'stand' | 'look' | 'wave' | 'think' | 'proud' | 'clap' | 'cheer' | 'dance' | 'point' | 'talk' | 'explain' | 'stretch'
  | 'launch' | 'fly' | 'hover' | 'watch' | 'loop' | 'land';

/** `aim`: hacia dónde señala o mira, visto desde el héroe. */
export interface MotionInput { t: number; aim: Vec }

interface Motion {
  /** Segundos que dura. Sin esto, sigue hasta que se pida otra. */
  seconds?: number;
  at: (input: MotionInput) => Pose;
}

/** Girar la cabeza hacia algo, sin torcer el cuello. */
export function lookAt([x, y, z]: Vec, most = 0.95): Vec {
  const flat = Math.hypot(x, z) || 1e-6;
  const turn = Math.max(-most, Math.min(most, Math.atan2(x, z)));
  return [Math.max(-0.5, Math.min(0.6, -Math.atan2(y, flat))) * 0.8, turn, 0];
}

const breathe = (t: number): Partial<Pose> => ({
  chest: [wave(t, 0.28) * 0.025, 0, 0], lift: wave(t, 0.28) * 0.004, wings: wave(t, 0.22) * 0.1
});

export const MOTIONS: Record<MotionName, Motion> = {
  stand: {
    at: ({ t, aim }) => pose({
      ...breathe(t), head: lookAt(aim, 0.7), hips: [0, 0, wave(t, 0.11) * 0.02],
      upperArmR: [-0.5, -1, 0.05 + wave(t, 0.28) * 0.04], upperArmL: [0.5, -1, 0.05 - wave(t, 0.28) * 0.04]
    })
  },
  look: {
    seconds: 4.2,
    at: ({ t }) => pose({ ...breathe(t), head: [-0.08, Math.sin(smooth(t / 4.2) * Math.PI * 2) * 0.85, 0], chest: [0, Math.sin(smooth(t / 4.2) * Math.PI * 2) * 0.2, 0] })
  },
  wave: {
    seconds: 2.8,
    at: ({ t, aim }) => pose({
      ...breathe(t), head: [lookAt(aim)[0], lookAt(aim)[1], 0.12], chest: [0, 0, 0.05],
      upperArmR: [-1, 0.35, 0.25], foreArmR: [-0.25 + wave(t, 1.7) * 0.55, 1, 0.25], wings: 0.15 + wave(t, 0.8) * 0.12
    })
  },
  think: {
    seconds: 4,
    at: ({ t, aim }) => pose({
      ...breathe(t), head: [0.12, lookAt(aim)[1] * 0.6 + 0.1, 0.16 + wave(t, 0.4) * 0.05],
      upperArmR: [-0.35, -0.75, 0.75], foreArmR: [0.5, 0.95, 0.55], upperArmL: [0.45, -0.95, 0.35], foreArmL: [-0.85, 0.1, 0.55]
    })
  },
  proud: {
    seconds: 3.4,
    at: ({ t }) => pose({ ...breathe(t), ...both([1, -0.85, -0.25], [-0.75, -0.75, 0.35]), chest: [-0.12, 0, 0], head: [-0.12, 0.25, 0], wings: 0.4 + wave(t, 0.5) * 0.08 })
  },
  clap: {
    seconds: 2.4,
    at: ({ t, aim }) => {
      const open = 0.12 + Math.abs(wave(t, 1.5)) * 0.5;
      return pose({ ...both([0.6, -0.55, 0.8], [-0.62 + open, 0.35, 0.8]), head: lookAt(aim), lift: Math.abs(wave(t, 1.5)) * 0.02, wings: 0.2 });
    }
  },
  cheer: {
    seconds: 2.2,
    at: ({ t }) => {
      const hop = Math.abs(Math.sin(t / 2.2 * Math.PI * 2)) * (1 - t / 4.4);
      // Las piernas se recogen a medida que sube
      const tuck = smooth(hop / 0.45);
      const jump = { ...legs(mixVec(STANDING.thighL, [0.35, -1, 0.25], tuck), mixVec(STANDING.shinL, [0.15, -1, -0.45], tuck)), ownLegs: 1 - tuck };
      return pose({ ...both([0.75, 0.9, 0.1], [0.1 + wave(t, 1.4) * 0.3, 1, 0.1]), ...jump, head: [-0.25, 0, wave(t, 0.9) * 0.1], chest: [-0.1, 0, 0], lift: hop * 0.16, wings: 0.45 + wave(t, 1.8) * 0.3, feet: hop * 0.5 });
    }
  },
  dance: {
    seconds: 4.8,
    at: ({ t }) => {
      const beat = wave(t, 0.85);
      return pose({
        hips: [0, beat * 0.2, beat * 0.09], chest: [0, -beat * 0.3, -beat * 0.13], head: [0, beat * 0.2, beat * 0.14],
        upperArmR: [-0.8, 0.1 + beat * 0.7, 0.4], foreArmR: [-0.1, 0.9, 0.5], upperArmL: [0.8, 0.1 - beat * 0.7, 0.4], foreArmL: [0.1, 0.9, 0.5],
        lift: Math.abs(beat) * 0.02, wings: 0.2 + beat * 0.25
      });
    }
  },
  point: {
    seconds: 3.2,
    at: ({ t, aim }) => {
      const [x, y, z] = aim;
      const size = Math.hypot(x, y, z) || 1;
      const to: Vec = [x / size, y / size + 0.12, z / size];
      const side = x < 0;
      const nod = wave(t, 0.9) * 0.05;
      const arm: Partial<Pose> = side ? { upperArmR: to, foreArmR: to, upperArmL: [0.9, -0.85, -0.2], foreArmL: [-0.6, -0.8, 0.35] } : { upperArmL: to, foreArmL: to, upperArmR: [-0.9, -0.85, -0.2], foreArmR: [0.6, -0.8, 0.35] };
      return pose({ ...breathe(t), ...arm, head: [lookAt(aim)[0] + nod, lookAt(aim)[1], 0], chest: [0, lookAt(aim)[1] * 0.3, 0] });
    }
  },
  /** Conversa con las manos: tres gestos que se turnan. */
  talk: {
    at: ({ t, aim }) => {
      const turn = t / 2.3;
      const mix = smooth((turn % 1 - 0.78) / 0.22);
      const gestures: Partial<Pose>[] = [
        both([0.6, -0.75, 0.5], [0.55, -0.05, 0.9]),
        { upperArmR: [-0.65, -0.55, 0.6], foreArmR: [-0.2, 0.75, 0.75], upperArmL: [0.5, -1, 0.1], foreArmL: [0.2, -0.75, 0.65] },
        { upperArmL: [0.85, -0.35, 0.45], foreArmL: [0.6, 0.6, 0.6], upperArmR: [-0.5, -1, 0.1], foreArmR: [-0.2, -0.75, 0.65] }
      ];
      const [from, to] = [gestures[Math.floor(turn) % 3], gestures[(Math.floor(turn) + 1) % 3]];
      const base = blendPose(pose(from), pose(to), mix);
      const small = wave(t, 0.8) * 0.09;
      return {
        ...base, foreArmR: [base.foreArmR[0], base.foreArmR[1] + small, base.foreArmR[2]], foreArmL: [base.foreArmL[0], base.foreArmL[1] - small, base.foreArmL[2]],
        head: [lookAt(aim)[0] + wave(t, 0.65) * 0.07, lookAt(aim)[1] + wave(t, 0.23) * 0.12, wave(t, 0.31) * 0.09],
        chest: [0.03, wave(t, 0.27) * 0.1, 0], wings: 0.15 + wave(t, 0.35) * 0.12, lift: Math.abs(wave(t, 0.4)) * 0.008
      };
    }
  },
  /** Muestra algo grande por encima de la cabeza. */
  explain: {
    at: ({ t, aim }) => {
      const open = 0.5 + wave(t, 0.22) * 0.5;
      return pose({
        ...both([0.8, 0.05 + open * 0.45, 0.45], [0.45 - open * 0.15, 0.85, 0.35]), head: [-0.14 + wave(t, 0.5) * 0.05, lookAt(aim)[1] * 0.5 + wave(t, 0.2) * 0.2, 0],
        chest: [-0.06, 0, 0], wings: 0.35 + open * 0.2
      });
    }
  },
  stretch: {
    seconds: 3.6,
    at: ({ t }) => {
      const up = Math.sin(smooth(t / 3.6) * Math.PI);
      return blendPose(STANDING, pose({ ...both([0.45, 1, -0.1], [-0.25, 1, -0.1]), chest: [-0.18, 0, wave(t, 0.4) * 0.12], head: [-0.25, 0, 0], wings: 0.7, lift: 0.015 }), up);
    }
  },
  /** Se agacha, junta fuerza y sale disparado. */
  launch: {
    seconds: 0.95,
    at: ({ t }) => {
      const down = smooth(t / 0.45) * (1 - smooth((t - 0.6) / 0.25));
      const crouch = pose({ ...both([0.6, -0.7, -0.6], [0.4, -0.8, -0.4]), ...legs([0.45, -0.6, 0.75], [0.1, -0.75, -0.7]), hips: [0.35, 0, 0], chest: [0.2, 0, 0], head: [-0.75, 0, 0], lift: -0.085, wings: -0.3, hands: smooth(t / 0.6), feet: smooth(t / 0.6) });
      const up = pose({ ...both([0.32, -1, -0.1], [0.24, -1, 0]), ...legs([0.12, -1, 0], [0.06, -1, -0.05]), head: [-0.35, 0, 0], wings: -0.1, hands: 1, feet: 1 });
      return blendPose(up, crouch, down);
    }
  },
  /** Acostado en el aire, brazos pegados y la cabeza en alto. El cuerpo entero lo inclina quien lo lleva. */
  fly: {
    at: ({ t }) => pose({
      ...both([0.34, -1, -0.22 + wave(t, 0.6) * 0.03], [0.26, -1, -0.12]), ...legs([0.1, -1, -0.02 + wave(t, 0.7) * 0.04], [0.05, -1, -0.12]),
      head: [-0.85, wave(t, 0.17) * 0.25, 0], chest: [-0.08, 0, 0], wings: -0.35 + wave(t, 1.1) * 0.06, hands: 0.95, feet: 1
    })
  },
  /** De pie en el aire: las palmas empujan hacia abajo. */
  hover: {
    at: ({ t, aim }) => pose({
      ...both([0.72, -0.85, 0.05 + wave(t, 0.5) * 0.06], [0.42, -1, 0.12]), thighR: [-0.16, -1, 0.3 + wave(t, 0.33) * 0.05], shinR: [-0.08, -1, -0.4],
      thighL: [0.16, -1, 0.05 - wave(t, 0.33) * 0.05], shinL: [0.08, -1, -0.22], ownLegs: 0, hips: [0.06, 0, wave(t, 0.21) * 0.04],
      head: lookAt(aim), chest: [0, lookAt(aim)[1] * 0.25, 0], wings: 0.1 + wave(t, 0.9) * 0.14, hands: 0.5, feet: 0.6
    })
  },
  /** Observa con interés: manos en las caderas, en el aire. */
  watch: {
    at: ({ t, aim }) => pose({
      ...both([1, -0.8, -0.2], [-0.7, -0.75, 0.4]), thighR: [-0.14, -1, 0.35], shinR: [-0.05, -1, -0.55], thighL: [0.14, -1, 0.1], shinL: [0.06, -1, -0.25], ownLegs: 0,
      head: [lookAt(aim)[0] + wave(t, 0.4) * 0.05, lookAt(aim)[1], wave(t, 0.19) * 0.12], chest: [0.08, lookAt(aim)[1] * 0.3, 0], wings: 0.12 + wave(t, 0.9) * 0.14, feet: 0.85
    })
  },
  loop: {
    seconds: 1.5,
    at: ({ t }) => pose({ ...both([0.5, 0.95, 0.2], [0.2, 1, 0.1]), ...legs([0.12, -1, 0], [0.06, -1, -0.1]), head: [-0.3, 0, 0], wings: -0.2 + wave(t, 1) * 0.1, feet: 1 })
  },
  /** Cae con una rodilla abajo y un puño al suelo, y se pone de pie. */
  land: {
    seconds: 1.7,
    at: ({ t }) => {
      const up = smooth((t - 0.75) / 0.8);
      const down = pose({
        upperArmR: [-0.3, -0.85, 0.65], foreArmR: [0.05, -1, 0.25], upperArmL: [0.9, 0.25, -0.75], foreArmL: [0.55, 0.6, -0.75],
        thighR: [-0.35, -0.85, 0.05], shinR: [-0.1, -0.35, -0.95], thighL: [0.42, -0.25, 0.95], shinL: [0.08, -1, -0.12], ownLegs: 0,
        hips: [0.42, 0.12, 0], chest: [0.22, 0, 0], head: [-0.5, -0.1, 0], lift: -0.13, wings: 0.75
      });
      return blendPose(down, STANDING, up);
    }
  }
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixVec = (a: Vec, b: Vec, t: number): Vec => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const unit = (v: Vec): Vec => { const size = Math.hypot(...v) || 1; return [v[0] / size, v[1] / size, v[2] / size]; };

/** `t`: 0 es `a` y 1 es `b`. */
export function blendPose(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const result = {} as Record<string, number | Vec>;
  (Object.keys(a) as (keyof Pose)[]).forEach(key => {
    const [from, to] = [a[key], b[key]];
    if (typeof from === 'number') result[key] = mix(from, to as number, t);
    // Las direcciones se mezclan del mismo largo: si no, manda la más larga
    else result[key] = key === 'hips' || key === 'chest' || key === 'head' ? mixVec(from, to as Vec, t) : mixVec(unit(from), unit(to as Vec), t);
  });
  return result as unknown as Pose;
}

/** Cuánto tarda en pasar de un movimiento a otro. */
const CROSSFADE = 0.32;

/** Lleva la cuenta de qué movimiento va y lo mezcla con el anterior. */
export class HeroMotion {
  name: MotionName = 'stand';
  private t = 0;
  private from: Pose = STANDING;
  private now: Pose = STANDING;
  private faded = 1;

  play(name: MotionName, restart = true): void {
    if (name === this.name && !restart) return;
    this.from = this.now;
    this.faded = 0;
    this.name = name;
    this.t = 0;
  }

  /** ¿Terminó el gesto? Los que se repiten no terminan nunca. */
  get done(): boolean {
    const { seconds } = MOTIONS[this.name];
    return seconds !== undefined && this.t >= seconds;
  }

  get progress(): number {
    return Math.min(1, this.t / (MOTIONS[this.name].seconds ?? Infinity));
  }

  update(time: number, aim: Vec): Pose {
    this.t += time;
    this.faded = Math.min(1, this.faded + time / CROSSFADE);
    const { seconds, at } = MOTIONS[this.name];
    const goal = at({ t: seconds === undefined ? this.t : Math.min(this.t, seconds), aim });
    this.now = blendPose(this.from, goal, smooth(this.faded));
    return this.now;
  }
}
