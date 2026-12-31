/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que cada héroe cuenta de su energía. Se escucha si se quiere: no hay preguntas, premios ni
 * nada que quede pendiente. Todo lo que se dice es verdad, aunque se diga en pocas palabras.
 *
 * Las voces están grabadas en `public/voces`. Si se cambia una frase hay que volver a grabarla con
 * `scripts/voces/grabar.py`: mientras tanto, esa frase la dice la voz del aparato.
 */

import { BlockInstance } from '../../types';
import { HeroMoment } from '../heroes/livingHero';
import { getMission, getMissionPicture } from '../missions/missions';

/** En `false`, los héroes solo decoran su mundo. */
export const HERO_TALK_ENABLED = true;

export type PictureName =
  | 'sun' | 'panel' | 'light-trip' | 'river' | 'dam' | 'water-cycle' | 'wind' | 'turbine' | 'warm-air' | 'warm' | 'hot-cold' | 'geothermal'
  | 'magnet' | 'poles' | 'compass' | 'atom' | 'split' | 'steam' | 'roll' | 'fast' | 'slide' | 'light-gas' | 'water-split' | 'bus'
  | 'tiny' | 'coin' | 'led' | 'earth' | 'leaf' | 'food' | 'together' | 'wires' | 'switch';

export interface LessonPage {
  title: string;
  text: string;
  /** Dibujo de `LessonPicture`, o piezas de algo para construir. */
  picture: PictureName | BlockInstance[];
}

export interface Lesson {
  hero: string;
  pages: LessonPage[];
  /** Para que un adulto lo lea y lo converse. No se dice en voz alta. */
  more: string;
  /** Lo que dice mientras vuela por el mundo. */
  lines: { hello: string; praise: string[]; fact: string[]; invite: string };
}

const piece = (blockDefinitionId: string, colorId: string, x: number, y: number, z = 0, rotation = 0): BlockInstance => ({
  instanceId: `lesson-${x}-${y}-${z}`, blockDefinitionId, colorId, x, y, z, rotation
} as BlockInstance);

/** Se hace con la bandeja del Pequeño constructor: puerta roja, ventana celeste y paneles azules encima. */
const SOLAR_HOUSE: BlockInstance[] = [
  ...[0, 1].flatMap(z => [10, 12, 14].flatMap(x => [10, 12].map(y =>
    piece('block_2x2', y === 12 && x === 12 && z === 0 ? 'kinetrix' : x === 14 && y === 10 && z === 1 ? 'aero' : 'foton', x, y, z)))),
  ...[10, 12, 14].flatMap(x => [10, 12].map(y => piece('block_2x2', 'hydro', x, y, 2))),
  piece('orbi_block_2x4', 'hydro', 11, 11, 3),
  piece('block_alto_1x1', 'termo', 18, 12), piece('orbi_copa_arbol', 'aton', 17.5, 11.5, 2)
];

/** La última ventana invita a hacer la misma idea que ya tiene el mundo. */
const idea = (id: string) => getMissionPicture(getMission(id)!);

/** Por identificador de mundo. */
const LESSONS: Record<string, Lesson> = {
  foton: {
    hero: 'FOTON',
    pages: [
      { title: '¡Hola! Soy FOTON', text: 'Soy la energía de la luz. El Sol nos da luz y calor cada día.', picture: 'sun' },
      { title: 'Atrapo la luz', text: 'Un panel solar recibe la luz del Sol y la convierte en electricidad. ¡Y la lámpara se enciende!', picture: 'panel' },
      { title: '¡Soy muy rápido!', text: 'Nada viaja más rápido que la luz. Del Sol a la Tierra tarda unos ocho minutos.', picture: 'light-trip' },
      { title: '¡Ahora tú!', text: '¿Hacemos una casa con paneles azules en el techo?', picture: SOLAR_HOUSE }
    ],
    more: 'La luz viaja en paquetes diminutos llamados fotones: de ahí viene mi nombre. De noche los paneles descansan, y por eso parte de la electricidad se guarda en baterías. Importante: nunca se mira directo al Sol, porque daña los ojos.',
    lines: {
      hello: '¡Hola! Soy FOTON. Voy a volar un ratito. ¡Quiero ver lo que construyes!',
      praise: ['¡Guau! ¡Eso brilla como el Sol!', '¡Qué linda idea! Me encanta.', '¡Lo hiciste tú! ¡Es genial!'],
      fact: ['¿Sabías que las plantas usan la luz del Sol para crecer?', 'La sombra aparece cuando algo tapa la luz. ¡Busca la tuya!'],
      invite: 'Si quieres, hagamos una torre muy alta, hasta el Sol.'
    }
  },
  hydro: {
    hero: 'HYDRO',
    pages: [
      { title: '¡Hola! Soy HYDRO', text: 'Soy la energía del agua que se mueve. Vivo en los ríos, en la lluvia y en las olas.', picture: 'river' },
      { title: 'El agua empuja', text: 'En una represa, el agua cae y hace girar una rueda grande. ¡Así se hace electricidad!', picture: 'dam' },
      { title: 'El viaje del agua', text: 'El agua sube al cielo, se hace nube y vuelve a caer como lluvia. ¡Siempre está viajando!', picture: 'water-cycle' },
      { title: '¡Ahora tú!', text: '¿Hacemos un puente para que el agua pase por debajo?', picture: idea('hydro') }
    ],
    more: 'Esa rueda se llama turbina, y mueve un generador que produce la electricidad. El agua no se gasta: sigue su camino por el río. En Chile, una buena parte de la electricidad viene del agua. Importante: cerca de un río, una piscina o el mar, siempre con un adulto.',
    lines: {
      hello: '¡Hola! Soy HYDRO. ¡Vamos a jugar! Yo te miro desde el aire.',
      praise: ['¡Splash! ¡Qué bien te quedó!', '¡Me gusta mucho lo que hiciste!', '¡Qué gran idea! Sigue así.'],
      fact: ['¿Sabías que la nieve de las montañas se derrite y llena los ríos?', 'Si cierras la llave mientras te lavas los dientes, cuidas el agua.'],
      invite: 'Si quieres, hagamos un puente para que pase el agua.'
    }
  },
  aero: {
    hero: 'AERO',
    pages: [
      { title: '¡Hola! Soy AERO', text: 'Soy la energía del viento. No me ves, pero me sientes cuando se mueven las hojas.', picture: 'wind' },
      { title: 'El viento empuja', text: 'El viento hace girar las aspas de una torre muy alta. ¡Y al girar, se hace electricidad!', picture: 'turbine' },
      { title: '¿De dónde vengo?', text: 'El Sol calienta el aire, y el tibio sube. El fresco corre a su lugar. ¡Eso es el viento!', picture: 'warm-air' },
      { title: '¡Ahora tú!', text: '¿Hacemos una escalera para subir a las nubes?', picture: idea('aero') }
    ],
    more: 'Esas torres se llaman aerogeneradores, y muchas son más altas que un edificio de treinta pisos. Cuando el viento es demasiado fuerte se detienen solas para no dañarse. Prueben juntos: un remolino de papel gira con el mismo viento que mueve las aspas.',
    lines: {
      hello: '¡Hola! Soy AERO. ¡Mira cómo vuelo! Tú construye, yo te acompaño.',
      praise: ['¡Uuuh! ¡Eso quedó volando de lindo!', '¡Qué bien te quedó! Me gusta.', '¡Bravo! ¡Tienes muy buenas ideas!'],
      fact: ['¿Sabías que las semillas viajan con el viento?', 'Sopla tu mano. ¡Acabas de hacer un vientito!'],
      invite: 'Si quieres, hagamos una escalera hasta las nubes.'
    }
  },
  termo: {
    hero: 'TERMO',
    pages: [
      { title: '¡Hola! Soy TERMO', text: 'Soy la energía del calor. Te abrigo con el Sol, con una manta y con una sopa calentita.', picture: 'warm' },
      { title: 'El calor viaja', text: 'El calor va de lo caliente a lo frío. Por eso el hielo se derrite en tu mano.', picture: 'hot-cold' },
      { title: 'Calor bajo la tierra', text: 'Muy abajo, la Tierra está caliente. El vapor sube, mueve una rueda ¡y se hace electricidad!', picture: 'geothermal' },
      { title: '¡Ahora tú!', text: '¿Hacemos un volcán con fuego arriba?', picture: idea('termo') }
    ],
    more: 'La energía que viene del calor de la Tierra se llama geotermia. En el norte de Chile está Cerro Pabellón, la primera planta geotérmica de Sudamérica. Importante: la cocina, la plancha y el agua hirviendo queman, y solo las usan los adultos.',
    lines: {
      hello: '¡Hola! Soy TERMO. ¡Qué calentito está aquí! Voy a mirar lo que haces.',
      praise: ['¡Fuego, fuego! ¡Qué bien te quedó!', '¡Me encanta! Lo hiciste muy bien.', '¡Eso está buenísimo!'],
      fact: ['Frota tus manos muy rápido. ¿Sientes el calorcito?', '¿Sabías que tu cuerpo también hace calor? Por eso te abriga la manta.'],
      invite: 'Si quieres, hagamos un volcán con fuego arriba.'
    }
  },
  magne: {
    hero: 'MAGNE',
    pages: [
      { title: '¡Hola! Soy MAGNE', text: 'Soy la energía de los imanes. Atraigo cosas de hierro ¡sin tocarlas!', picture: 'magnet' },
      { title: 'Dos lados', text: 'Un imán tiene dos lados. Si son distintos se juntan, y si son iguales se empujan. ¡Tócalos!', picture: 'poles' },
      { title: 'La Tierra es un imán', text: 'La Tierra es un imán gigante. Por eso la brújula siempre encuentra el norte.', picture: 'compass' },
      { title: '¡Ahora tú!', text: '¿Hacemos dos torres iguales, como los dos lados de un imán?', picture: idea('magne') }
    ],
    more: 'Los lados del imán se llaman polos. Al mover un imán cerca de un cable de cobre aparece electricidad: así funcionan casi todos los generadores, los del agua, del viento y del vapor. Importante: los imanes pequeños son muy peligrosos si se tragan; se guardan lejos de los niños.',
    lines: {
      hello: '¡Hola! Soy MAGNE. ¡Tus ideas me atraen! Voy a verlas de cerca.',
      praise: ['¡Clac! ¡Qué bien se juntó todo!', '¡Me gusta mucho lo que hiciste!', '¡Qué maravilla! ¡Lo hiciste tú!'],
      fact: ['¿Sabías que algunas aves sienten el norte para viajar?', 'Un imán no atrae la madera ni el plástico. ¡Le gusta el hierro!'],
      invite: 'Si quieres, hagamos dos torres iguales.'
    }
  },
  aton: {
    hero: 'ATON',
    pages: [
      { title: '¡Hola! Soy ATON', text: 'Soy la energía que está dentro de los átomos. Todo está hecho de átomos: ¡tú también!', picture: 'atom' },
      { title: 'Un centro muy fuerte', text: 'Cuando el centro de un átomo grande se parte en dos, sale muchísimo calor.', picture: 'split' },
      { title: 'Calor que hace luz', text: 'Ese calor hierve agua. El vapor mueve una rueda ¡y se hace electricidad!', picture: 'steam' },
      { title: '¡Ahora tú!', text: '¿Unimos seis piezas, como un átomo grande?', picture: idea('aton') }
    ],
    more: 'Partir el centro de un átomo se llama fisión, y ocurre en centrales nucleares muy cuidadas. No sale humo por hacerlo, pero sus residuos deben guardarse con mucho cuidado durante muchísimo tiempo. El símbolo amarillo y negro que llevo significa «radiación»: si lo ven, no se acerquen.',
    lines: {
      hello: '¡Hola! Soy ATON. Lo pequeño puede ser muy fuerte. ¡A construir!',
      praise: ['¡Bum, qué idea! ¡Me encantó!', '¡Pieza a pieza lo lograste!', '¡Qué bien te quedó! ¡Bravo!'],
      fact: ['¿Sabías que en un granito de arena hay muchísimos átomos?', 'Tus bloques son como los átomos: juntos hacen cosas grandes.'],
      invite: 'Si quieres, juntemos seis piezas, como un átomo grande.'
    }
  },
  kinetrix: {
    hero: 'KINETRIX',
    pages: [
      { title: '¡Hola! Soy KINETRIX', text: 'Soy la energía del movimiento. Todo lo que corre, rueda o salta me tiene a mí.', picture: 'roll' },
      { title: '¡Más rápido!', text: 'Mientras más rápido va algo, más energía de movimiento tiene. ¡Y más le cuesta frenar!', picture: 'fast' },
      { title: 'Subir y bajar', text: 'Al subir al resbalín guardas energía. Al bajar, ¡se vuelve velocidad!', picture: 'slide' },
      { title: '¡Ahora tú!', text: '¿Hacemos un auto que ande?', picture: idea('kinetrix') }
    ],
    more: 'La energía del movimiento se llama cinética, y la que se guarda al subir se llama potencial. En un columpio se turnan todo el tiempo. Importante: como frenar cuesta más cuando se va rápido, en bicicleta usamos casco y en el auto, siempre la silla o el cinturón.',
    lines: {
      hello: '¡Hola! Soy KINETRIX. ¡No puedo quedarme quieto! ¡Vamos, vamos!',
      praise: ['¡A toda velocidad! ¡Qué bien!', '¡Eso sí que se mueve! Me encanta.', '¡Qué buena idea tuviste!'],
      fact: ['¿Sabías que cuando corres conviertes tu comida en movimiento?', 'Salta tres veces. ¡Eso es energía de movimiento!'],
      invite: 'Si quieres, hagamos un auto que ande.'
    }
  },
  h2nova: {
    hero: 'H2NOVA',
    pages: [
      { title: '¡Hola! Soy H2NOVA', text: 'Llevo la energía del hidrógeno. Es el gas más liviano que existe. ¡Flota hacia arriba!', picture: 'light-gas' },
      { title: 'Escondido en el agua', text: 'El hidrógeno está dentro del agua. Con electricidad del Sol o del viento lo podemos sacar.', picture: 'water-split' },
      { title: 'Un bus muy limpio', text: 'Un bus con hidrógeno anda sin echar humo. ¡Solo le sale agua!', picture: 'bus' },
      { title: '¡Ahora tú!', text: '¿Hacemos una casa con ventana y techo?', picture: idea('h2nova') }
    ],
    more: 'Si la electricidad que separa el agua viene del Sol o del viento, se llama hidrógeno verde: sirve para guardar esa energía y usarla después. En Chile ya hay proyectos en el norte y en Magallanes. Importante: el hidrógeno es muy inflamable y solo lo manejan especialistas.',
    lines: {
      hello: '¡Hola! Soy H2NOVA. ¡Soy tan liviano que floto! Te miro desde aquí.',
      praise: ['¡Burbujas de alegría! ¡Qué lindo!', '¡Me gusta mucho! ¡Bien hecho!', '¡Tú sí que sabes construir!'],
      fact: ['¿Sabías que el Sol tiene muchísimo hidrógeno?', 'En cada gotita de agua hay hidrógeno. ¡Hasta en la lluvia!'],
      invite: 'Si quieres, hagamos una casa con ventana y techo.'
    }
  },
  quantum: {
    hero: 'QUANTUM',
    pages: [
      { title: '¡Hola! Soy QUANTUM', text: 'Vivo en lo más pequeñito que existe. ¡Tan chiquitito que no se puede ver!', picture: 'tiny' },
      { title: 'Un mundo raro', text: 'Mientras gira, una moneda parece cara y sello a la vez. Lo pequeñito es un poco así.', picture: 'coin' },
      { title: 'Ayudo todos los días', text: 'Gracias a lo pequeñito funcionan las luces de colores, las pantallas y los paneles solares.', picture: 'led' },
      { title: '¡Ahora tú!', text: '¿Hacemos un portal para pasar por debajo?', picture: idea('quantum') }
    ],
    more: 'La física cuántica estudia átomos, electrones y luz. La moneda es solo una comparación: una partícula puede estar en una mezcla de varios estados hasta que se la mide, y a eso se le llama superposición. Los LED, los láseres y los chips existen gracias a estas ideas.',
    lines: {
      hello: '¡Hola! Soy QUANTUM. ¿Estoy aquí o allá? ¡Voy a mirar lo que haces!',
      praise: ['¡Increíble! ¡Eso es de otro mundo!', '¡Qué idea tan genial!', '¡Me encanta lo que inventaste!'],
      fact: ['¿Sabías que la luz viene en pedacitos muy, muy pequeños?', 'Una pantalla está hecha de puntitos de luz. ¡Son muchísimos!'],
      invite: 'Si quieres, hagamos un portal para pasar por debajo.'
    }
  },
  gaia: {
    hero: 'GAIA',
    pages: [
      { title: '¡Hola! Soy GAIA', text: 'Soy la energía de la Tierra y de la vida. Estoy en las plantas, los animales y en ti.', picture: 'earth' },
      { title: 'La hoja cocina', text: 'Una hoja junta luz, agua y aire, y prepara su alimento. ¡Y nos regala oxígeno!', picture: 'leaf' },
      { title: 'Energía en tu plato', text: 'Cuando comes una fruta, recibes energía del Sol que la planta guardó para ti.', picture: 'food' },
      { title: '¡Ahora tú!', text: '¿Plantamos tres árboles?', picture: idea('gaia') }
    ],
    more: 'Lo que hacen las hojas se llama fotosíntesis. Casi toda la vida depende de ella, porque así entra la energía del Sol a la comida. Los restos de plantas y animales también dan energía: se llama biomasa. Prueben juntos: pongan un poroto en algodón húmedo y mírenlo crecer.',
    lines: {
      hello: '¡Hola! Soy GAIA. ¡Qué bueno que viniste! Aquí todo crece.',
      praise: ['¡Qué hermoso! ¡Tu mundo florece!', '¡Lo hiciste con mucho cariño!', '¡Me gusta mucho! ¡Bien hecho!'],
      fact: ['¿Sabías que las abejas ayudan a que nazcan las frutas?', 'Un árbol es la casa de muchos animalitos.'],
      invite: 'Si quieres, plantemos tres árboles.'
    }
  },
  city: {
    hero: 'ENERGY',
    pages: [
      { title: '¡Hola! Soy ENERGY', text: 'En mi ciudad se juntan todas las energías. ¡Cada una ayuda a su manera!', picture: 'together' },
      { title: 'El camino de la luz', text: 'La electricidad viaja por cables muy largos, desde muy lejos hasta tu casa.', picture: 'wires' },
      { title: 'Cuidar la energía', text: 'Si apagas la luz al salir, cuidas la energía. ¡Prueba con esta!', picture: 'switch' },
      { title: '¡Ahora tú!', text: '¿Hacemos tres edificios para la ciudad?', picture: idea('city') }
    ],
    more: 'La electricidad de una ciudad es una mezcla: Sol, viento, agua, gas y más, según la hora y el lugar. En Chile, el Sol y el viento ya son una parte muy importante. Importante: los enchufes y los cables no se tocan, y nunca con las manos mojadas.',
    lines: {
      hello: '¡Hola! Soy ENERGY. ¡Qué bueno que viniste a la ciudad! ¿Qué vamos a construir?',
      praise: ['¡Uau! ¡La ciudad está más linda!', '¡Me encanta! ¡Tú sí que sabes!', '¡Eso quedó genial! ¡Bravo!'],
      fact: ['¿Sabías que de noche la ciudad se ve brillar desde el espacio?', 'Tu refrigerador trabaja todo el día para cuidar tu comida.'],
      invite: 'Si quieres, hagamos tres edificios.'
    }
  }
};

export const getLesson = (worldId: string | undefined): Lesson | undefined =>
  HERO_TALK_ENABLED && worldId ? LESSONS[worldId] : undefined;

/** Lo que se oye en una ventana: su título y su texto. */
export const getPageSpeech = ({ title, text }: LessonPage): string => `${title}${/[!?]$/.test(title) ? '' : '.'} ${text}`;

export interface Line { key: string; text: string }

/** Una frase para cada momento. `turn` va rotando las que hay para no repetirse. */
export function getLine(lesson: Lesson, moment: HeroMoment, turn: number): Line {
  const options = lesson.lines[moment];
  if (typeof options === 'string') return { key: moment, text: options };
  const i = turn % options.length;
  return { key: `${moment}${i + 1}`, text: options[i] };
}

/** Todo lo que dice un héroe, con el nombre de su grabación. */
export const getAllLines = (lesson: Lesson): Line[] => [
  ...lesson.pages.map((page, i) => ({ key: `p${i + 1}`, text: getPageSpeech(page) })),
  { key: 'hello', text: lesson.lines.hello },
  ...lesson.lines.praise.map((text, i) => ({ key: `praise${i + 1}`, text })),
  ...lesson.lines.fact.map((text, i) => ({ key: `fact${i + 1}`, text })),
  { key: 'invite', text: lesson.lines.invite }
];
