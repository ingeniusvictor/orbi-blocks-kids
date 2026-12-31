/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Preguntas de cada energía. Se responden tocando un dibujo: nadie necesita leer. No hay puntos ni
 * errores que cuenten; la respuesta siempre enseña algo que es verdad.
 *
 * Los dibujos son caracteres que ya trae Android 10 o más nuevo.
 */

import { Line } from '../heroTalk/lessons';

export interface PictureOption { picture: string; label: string }

export interface EnergyQuestion {
  id: string;
  text: string;
  /** La primera es la respuesta; en la pantalla salen mezcladas. */
  options: readonly [PictureOption, PictureOption, PictureOption];
  answer: string;
}

const option = (picture: string, label: string): PictureOption => ({ picture, label });
const ask = (id: string, text: string, right: PictureOption, other: PictureOption, another: PictureOption, answer: string): EnergyQuestion =>
  ({ id, text, options: [right, other, another], answer });

export const QUESTIONS: Record<string, readonly EnergyQuestion[]> = {
  foton: [
    ask('q1', '¿Quién nos da luz de día?', option('☀️', 'El Sol'), option('🌧️', 'La lluvia'), option('🧦', 'Los calcetines'), '¡Sí, el Sol! Su luz viaja por el espacio y entra por tu ventana.'),
    ask('q2', '¿Quién necesita la luz del Sol para crecer?', option('🌻', 'La flor'), option('🪑', 'La silla'), option('⚽', 'La pelota'), '¡La flor! Con luz, agua y aire se hace grande.'),
    ask('q3', '¿Qué te pones para cuidarte del Sol?', option('🧢', 'El gorro'), option('🎈', 'El globo'), option('🥄', 'La cuchara'), '¡El gorro! Y nunca miramos directo al Sol.')
  ],
  hydro: [
    ask('q1', '¿Quién vive en el agua?', option('🐟', 'El pez'), option('🐔', 'La gallina'), option('🐈', 'El gato'), '¡El pez! El agua es su casa. Por eso la cuidamos.'),
    ask('q2', '¿De dónde cae la lluvia?', option('☁️', 'La nube'), option('🌳', 'El árbol'), option('🚗', 'El auto'), '¡De la nube! Las nubes están hechas de gotitas de agua.'),
    ask('q3', 'Si el agua se pone muy fría, ¿en qué se convierte?', option('🧊', 'El hielo'), option('🔥', 'El fuego'), option('🍞', 'El pan'), '¡En hielo! Y con calor vuelve a ser agua.')
  ],
  aero: [
    ask('q1', '¿Quién vuela con el viento?', option('🪁', 'El volantín'), option('🐘', 'El elefante'), option('🧱', 'El ladrillo'), '¡El volantín! El viento lo empuja y lo sube.'),
    ask('q2', '¿Qué hay adentro de un globo?', option('💨', 'El aire'), option('🍫', 'El chocolate'), option('🧦', 'Los calcetines'), '¡Aire! No lo vemos, pero ocupa lugar.'),
    ask('q3', '¿Qué barco se mueve con el viento?', option('⛵', 'El velero'), option('🚤', 'La lancha'), option('🦆', 'El pato'), '¡El velero! Su vela atrapa el viento y lo lleva.')
  ],
  termo: [
    ask('q1', '¿Cuál está caliente?', option('🔥', 'El fuego'), option('🍦', 'El helado'), option('⛄', 'El muñeco de nieve'), '¡El fuego! Lo caliente se mira y no se toca.'),
    ask('q2', '¿Cuál se derrite con el calor?', option('🍦', 'El helado'), option('🔑', 'La llave'), option('👟', 'La zapatilla'), '¡El helado! El calor lo vuelve líquido.'),
    ask('q3', '¿Qué te pones cuando hace frío?', option('🧥', 'El abrigo'), option('👙', 'El traje de baño'), option('🕶️', 'Los lentes de sol'), '¡El abrigo! Guarda el calor de tu cuerpo.')
  ],
  magne: [
    ask('q1', '¿Cuál se pega a un imán?', option('📎', 'El clip'), option('🍎', 'La manzana'), option('🍃', 'La hoja'), '¡El clip! Es de metal, y el imán lo atrapa.'),
    ask('q2', '¿Quién usa un imán para encontrar el norte?', option('🧭', 'La brújula'), option('⏰', 'El reloj'), option('🥁', 'El tambor'), '¡La brújula! La Tierra es como un imán gigante.'),
    ask('q3', 'Si acerco mi imán, ¿a quién atrapa?', option('🔩', 'El tornillo'), option('🧸', 'El oso'), option('🥕', 'La zanahoria'), '¡Al tornillo! Tiene hierro, y al imán le encanta el hierro.')
  ],
  aton: [
    ask('q1', '¿Quién es más chiquito?', option('🐜', 'La hormiga'), option('🐘', 'El elefante'), option('🐕', 'El perro'), '¡La hormiga! Pero un átomo es muchísimo más chiquito.'),
    ask('q2', '¿Con qué miramos las cosas chiquititas?', option('🔬', 'El microscopio'), option('🔨', 'El martillo'), option('🎺', 'La trompeta'), '¡Con el microscopio! Muestra lo que el ojo no alcanza a ver.'),
    ask('q3', '¿Dónde se juntan átomos y sale muchísima luz?', option('☀️', 'El Sol'), option('🚲', 'La bicicleta'), option('🍌', 'El plátano'), '¡En el Sol! Por eso brilla y nos da calor.')
  ],
  kinetrix: [
    ask('q1', '¿Quién va más rápido?', option('🚀', 'El cohete'), option('🐢', 'La tortuga'), option('🐌', 'El caracol'), '¡El cohete! Mientras más rápido va, más energía lleva.'),
    ask('q2', '¿Cuál puede rodar?', option('⚽', 'La pelota'), option('📦', 'La caja'), option('📕', 'El libro'), '¡La pelota! Es redonda y no tiene esquinas que la frenen.'),
    ask('q3', '¿Quién se mueve a saltos?', option('🐸', 'La rana'), option('🐟', 'El pez'), option('🐍', 'La serpiente'), '¡La rana! Sus patas la empujan como un resorte.')
  ],
  h2nova: [
    ask('q1', '¿Quién viaja al espacio?', option('🚀', 'El cohete'), option('🚲', 'La bicicleta'), option('🚌', 'El bus'), '¡El cohete! Muchos usan hidrógeno para despegar.'),
    ask('q2', 'Un auto a hidrógeno, ¿qué bota por el tubo?', option('💧', 'El agua'), option('🍕', 'La pizza'), option('🌵', 'El cactus'), '¡Agua! Por eso no ensucia el aire.'),
    ask('q3', '¿Cuál no ensucia el aire?', option('🚲', 'La bicicleta'), option('🏭', 'La fábrica con humo'), option('🔥', 'El fuego'), '¡La bicicleta! La mueven tus piernas.')
  ],
  quantum: [
    ask('q1', '¿Cuál tiene un chip adentro?', option('📱', 'El teléfono'), option('🍌', 'El plátano'), option('🧦', 'Los calcetines'), '¡El teléfono! En su chip trabajan millones de partecitas.'),
    ask('q2', '¿Quién sigue instrucciones, una por una?', option('🤖', 'El robot'), option('🐮', 'La vaca'), option('🐥', 'El pollito'), '¡El robot! Primero una cosa, después la otra. Como tú al construir.'),
    ask('q3', 'La luz esconde muchos colores. ¿Dónde los ves?', option('🌈', 'El arcoíris'), option('🥛', 'El vaso de leche'), option('🥔', 'La papa'), '¡En el arcoíris! Las gotas de lluvia separan la luz en colores.')
  ],
  gaia: [
    ask('q1', '¿Dónde va la basura?', option('🗑️', 'El basurero'), option('🌊', 'El mar'), option('🌳', 'El bosque'), '¡En el basurero! Así cuidamos a los animales.'),
    ask('q2', '¿Quién limpia el aire?', option('🌳', 'El árbol'), option('🚗', 'El auto'), option('🏭', 'La fábrica con humo'), '¡El árbol! Con sus hojas limpia el aire que respiramos.'),
    ask('q3', '¿Quién ayuda a que nazcan las frutas?', option('🐝', 'La abeja'), option('🐊', 'El cocodrilo'), option('🐙', 'El pulpo'), '¡La abeja! Lleva un polvito de flor en flor.')
  ],
  city: [
    ask('q1', '¿Cuál se prende con electricidad?', option('💡', 'La ampolleta'), option('🕯️', 'La vela'), option('🌙', 'La Luna'), '¡La ampolleta! La electricidad le llega por los cables.'),
    ask('q2', 'Salimos de la pieza. ¿Qué apagamos?', option('💡', 'La luz'), option('🛏️', 'La cama'), option('🧸', 'El oso'), '¡La luz! Así no gastamos energía de más.'),
    ask('q3', '¿Dónde se guarda la energía para después?', option('🔋', 'La pila'), option('🥕', 'La zanahoria'), option('👒', 'El sombrero'), '¡En la pila! Pero ojo: las pilas nunca van a la boca.')
  ]
};

export const getQuestions = (worldId: string): readonly EnergyQuestion[] => QUESTIONS[worldId] ?? [];

export const getQuestionLines = ({ id, text, answer }: EnergyQuestion): { ask: Line; answer: Line } =>
  ({ ask: { key: id, text }, answer: { key: `${id}-yes`, text: answer } });
