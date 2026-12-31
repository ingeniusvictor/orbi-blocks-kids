/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lo que un héroe y el niño construyen juntos, pieza por pieza. Todo se hace con la bandeja del
 * Pequeño constructor. El color es una sugerencia: con otro también vale. Al final el héroe cuenta
 * qué tiene que ver con su energía e invita a seguir solo.
 *
 * Todo lo que se dice está grabado: si se cambia una frase hay que volver a grabarla.
 */

import { BlockInstance } from '../../types';
import { fitOnTrunk } from '../builder/engine/trunkFit';
import { getMark } from '../figures/figures';
import { Line } from '../heroTalk/lessons';

export interface BuildStep {
  piece: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotation: number;
  /** Qué se pone y qué parte es. */
  text: string;
}

export interface TogetherBuild {
  id: string;
  name: string;
  /** Cómo lo propone el héroe. */
  invite: string;
  steps: BuildStep[];
  end: string;
}

const PIECES = {
  square: 'block_2x2', long: 'orbi_block_2x4', column: 'block_alto_1x1', ramp: 'orbi_rampa_2x2', window: 'block_ventana_2x2',
  leaves: 'orbi_copa_arbol', wheels: 'motion-01-chassis-2x4', cab: 'motion-06-train-cab-2x2'
} as const;

type At = [x: number, y: number, z?: number, rotation?: number];

const step = (piece: keyof typeof PIECES, color: string, [x, y, z = 0, rotation = 0]: At, text: string): BuildStep =>
  ({ piece: PIECES[piece], color, x, y, z, rotation, text });

/** Tres por mundo, de la más fácil de contar a la más nueva. La primera es la que muestra su lección. */
export const TOGETHER: Record<string, readonly TogetherBuild[]> = {
  foton: [
    {
      id: 'solar', name: 'Una casa con paneles solares', invite: '¿Hacemos una casa que atrapa el Sol? ¡Yo te ayudo!',
      steps: [
        step('long', 'foton', [0, 0], 'Pon un bloque largo amarillo. Es el piso de la casa.'),
        step('long', 'foton', [0, 0, 1], 'Otro largo amarillo encima. ¡Ya hay paredes!'),
        step('ramp', 'hydro', [0, 0, 2, 90], 'Ahora una rampa azul. Es un panel solar.'),
        step('ramp', 'hydro', [2, 0, 2, 90], 'Y otro panel azul al lado. ¡Más luz!')
      ],
      end: '¡Lo hicimos! Los paneles miran al Sol y hacen electricidad para la casa. Ahora ponle lo que tú quieras.'
    },
    {
      id: 'sun-tower', name: 'Una torre hasta el sol', invite: '¿Hacemos una torre muy alta, hasta el Sol?',
      steps: [
        step('square', 'termo', [0, 0], 'Pon un bloque cuadrado naranjo. Así empieza la torre.'),
        step('square', 'foton', [0, 0, 1], 'Encima, uno amarillo.'),
        step('square', 'termo', [0, 0, 2], 'Otro naranjo. ¡Va creciendo!'),
        step('square', 'foton', [0, 0, 3], 'Otro amarillo. ¡Qué alta!'),
        step('column', 'foton', [0, 0, 4], 'Y arriba una columna amarilla, que apunta al Sol.')
      ],
      end: '¡Tu torre casi toca el Sol! Arriba de un cerro o de una torre no hay sombra, y llega más luz. ¿La haces más alta?'
    },
    {
      id: 'sunflower', name: 'Un girasol', invite: '¿Hacemos un girasol? ¡Es la flor que busca la luz!',
      steps: [
        step('square', 'aton', [0, 0], 'Pon un bloque cuadrado verde. Es el pasto.'),
        step('column', 'aton', [0, 0, 1], 'Encima, una columna verde. Es el tallo.'),
        step('leaves', 'foton', [0, 0, 3], 'Y las hojas, pero amarillas. ¡Son los pétalos!')
      ],
      end: '¡Qué lindo girasol! Cuando es chiquito se mueve para mirar al Sol, porque usa su luz para crecer. ¿Hacemos un jardín?'
    }
  ],
  hydro: [
    {
      id: 'bridge', name: 'Un puente', invite: '¿Hacemos un puente para que el agua pase por debajo?',
      steps: [
        step('square', 'foton', [0, 0], 'Pon un bloque cuadrado. Es una pata del puente.'),
        step('square', 'foton', [4, 0], 'Ahora la otra pata, un poco más lejos.'),
        step('long', 'hydro', [1, 0, 1], 'Y un bloque largo azul encima, para cruzar.')
      ],
      end: '¡Qué buen puente! El agua del río pasa por debajo, y con su fuerza puede mover una rueda. Ahora ponle lo que tú quieras.'
    },
    {
      id: 'dam', name: 'Una represa', invite: '¿Hacemos una represa? ¡Es un muro que junta mucha agua!',
      steps: [
        step('long', 'gaia', [0, 0], 'Pon un bloque largo blanco. Así empieza el muro.'),
        step('long', 'gaia', [0, 0, 1], 'Otro largo blanco encima. ¡Más alto!'),
        step('long', 'hydro', [0, 2], 'Ahora uno largo azul, pegado al muro. ¡Es el agua!'),
        step('square', 'hydro', [1, 2, 1], 'Y un cuadrado azul encima. ¡Llegó más agua!')
      ],
      end: '¡Lo hicimos! El agua empuja, cae con fuerza y hace girar una rueda que da electricidad. Ahora sigue tú.'
    },
    {
      id: 'slide', name: 'Un tobogán de agua', invite: '¿Hacemos un tobogán de agua? ¡Al agua, patos!',
      steps: [
        step('square', 'hydro', [0, 0], 'Pon un bloque cuadrado azul. Es la base.'),
        step('ramp', 'aero', [2, 0], 'Al lado, una rampa celeste. ¡Por ahí se resbala!'),
        step('ramp', 'aero', [0, 0, 1], 'Otra rampa encima del cuadrado. ¡Más largo!'),
        step('column', 'foton', [6, 0], 'Y una columna amarilla. Es la palmera.'),
        step('leaves', 'aton', [6, 0, 2], 'Ponle sus hojas verdes. ¡Qué rica sombra!')
      ],
      end: '¡Al agua! El agua siempre baja: nunca sube sola por el tobogán. Ahora ponle lo que tú quieras.'
    }
  ],
  aero: [
    {
      id: 'stairs', name: 'Una escalera a las nubes', invite: '¿Hacemos una escalera para subir a las nubes?',
      steps: [
        step('square', 'aero', [4, 0], 'Pon un bloque celeste. Es el escalón uno.'),
        step('square', 'hydro', [2, 0], 'Al lado, uno azul.'),
        step('square', 'hydro', [2, 0, 1], 'Y otro azul encima. ¡Es el escalón dos!'),
        step('square', 'aero', [0, 0], 'Ahora uno celeste, al lado.'),
        step('square', 'aero', [0, 0, 1], 'Otro celeste encima.'),
        step('square', 'aero', [0, 0, 2], 'Y uno más. ¡Es el escalón tres!')
      ],
      end: '¡Uno, dos, tres escalones! Mientras más alto subes, más viento hay. Por eso los molinos son tan altos.'
    },
    {
      id: 'windmill', name: 'Un molino de viento', invite: '¿Hacemos un molino para atrapar el viento?',
      steps: [
        step('square', 'gaia', [1, 0], 'Pon un bloque cuadrado blanco. Es la torre del molino.'),
        step('square', 'gaia', [1, 0, 1], 'Otro blanco encima. ¡Que sea bien alta!'),
        step('square', 'gaia', [1, 0, 2], 'Y otro más. ¡Allá arriba hay viento!'),
        step('long', 'aero', [0, 0, 3], 'Ahora un bloque largo celeste. ¡Son las aspas!')
      ],
      end: '¡Qué lindo molino! El viento empuja las aspas, giran y hacen electricidad. ¿Le pones un amigo al lado?'
    },
    {
      id: 'cloud', name: 'Una nube', invite: '¿Hacemos una nube que flota en el cielo?',
      steps: [
        step('column', 'aero', [0, 0], 'Pon una columna celeste.'),
        step('column', 'aero', [3, 0], 'Y otra columna, un poco más lejos.'),
        step('long', 'gaia', [0, 0, 2], 'Encima un bloque largo blanco. ¡Es la nube!'),
        step('square', 'gaia', [1, 0, 3], 'Y un cuadrado blanco, para que sea bien gordita.')
      ],
      end: '¡Una nube! No la vemos moverse sola: es el viento el que la lleva de paseo. Ahora sigue tú.'
    }
  ],
  termo: [
    {
      id: 'volcano', name: 'Un volcán', invite: '¿Hacemos un volcán? ¡La Tierra es calentita por dentro!',
      steps: [
        step('long', 'kinetrix', [0, 0], 'Pon un bloque largo rojo. Es el pie del volcán.'),
        step('long', 'kinetrix', [0, 2], 'Otro largo rojo, justo al lado.'),
        step('long', 'kinetrix', [0, 1, 1], 'Ahora uno encima, al medio.'),
        step('square', 'termo', [1, 1, 2], 'Y un cuadrado naranjo arriba. ¡Es la lava!')
      ],
      end: '¡Qué volcán! La lava es roca tan caliente que se derritió. Ahora ponle lo que tú quieras.'
    },
    {
      id: 'campfire', name: 'Una fogata', invite: '¿Hacemos una fogata para calentarnos las manos?',
      steps: [
        step('long', 'kinetrix', [0, 0], 'Pon un bloque largo rojo. Es la leña.'),
        step('square', 'termo', [1, 0, 1], 'Encima, un cuadrado naranjo. ¡Está prendiendo!'),
        step('column', 'termo', [1, 0, 2], 'Una columna naranja. ¡El fuego sube!'),
        step('leaves', 'foton', [1, 0, 4], 'Y las hojas amarillas arriba. ¡Son las llamas!')
      ],
      end: '¡Qué calorcito! El fuego da luz y calor. Se mira de lejos y siempre con un grande. ¿Ponemos amigos alrededor?'
    },
    {
      id: 'warm-house', name: 'Una casa calentita', invite: 'Hace frío. ¿Hacemos una casa calentita?',
      steps: [
        step('window', 'termo', [0, 1], 'Pon una ventana naranja. Es para mirar la nieve.'),
        step('column', 'termo', [0, 0], 'Atrás, una columna. Es la pared.'),
        step('column', 'termo', [1, 0], 'Otra columna al lado. ¡No entra el frío!'),
        step('square', 'kinetrix', [0, 0, 2], 'Y un techo rojo, para que el calor no se escape.'),
        step('column', 'gaia', [0, 0, 3], 'Arriba una columna blanca. ¡La chimenea!')
      ],
      end: '¡Qué rico está adentro! El aire caliente sube y se escapa por arriba. Por eso el techo ayuda tanto. Ahora sigue tú.'
    }
  ],
  magne: [
    {
      id: 'twins', name: 'Dos torres iguales', invite: '¿Hacemos dos torres iguales, como los dos lados de un imán?',
      steps: [
        step('square', 'magne', [0, 0], 'Pon un bloque rosado. Es la primera torre.'),
        step('square', 'magne', [4, 0], 'Otro rosado más allá. Es la segunda torre.'),
        step('square', 'magne', [0, 0, 1], 'Sube la primera. ¡Una más!'),
        step('square', 'magne', [4, 0, 1], 'Sube la segunda. ¡Están iguales!'),
        step('square', 'aero', [0, 0, 2], 'Un techo celeste para la primera.'),
        step('square', 'aero', [4, 0, 2], 'Y otro techo para la segunda.')
      ],
      end: '¡Son iguales! Los dos lados de un imán también tienen la misma fuerza. Ahora ponles lo que tú quieras.'
    },
    {
      id: 'magnet', name: 'Un imán', invite: '¿Hacemos un imán gigante?',
      steps: [
        step('long', 'kinetrix', [0, 0], 'Pon un bloque largo rojo. Es la panza del imán.'),
        step('column', 'kinetrix', [0, 0, 1], 'Una columna roja en una punta. ¡Es un brazo!'),
        step('column', 'gaia', [0, 0, 3], 'Encima, una columna blanca. Es la punta.'),
        step('column', 'kinetrix', [3, 0, 1], 'En el otro lado, otra columna roja.'),
        step('column', 'gaia', [3, 0, 3], 'Y su punta blanca. ¡Listo!')
      ],
      end: '¡Un imán! Sus puntas se llaman norte y sur. Atrapa cosas de hierro, como clavos y clips. ¿Qué le acercas?'
    },
    {
      id: 'crane', name: 'Una grúa', invite: '¿Hacemos una grúa con un imán muy fuerte?',
      steps: [
        step('square', 'foton', [0, 0], 'Pon un bloque amarillo. Es la base de la grúa.'),
        step('column', 'foton', [0, 0, 1], 'Encima, una columna amarilla.'),
        step('column', 'foton', [0, 0, 3], 'Otra columna más. ¡Qué alta!'),
        step('long', 'magne', [0, 0, 5], 'Y arriba un bloque largo rosado. ¡Es el brazo!')
      ],
      end: '¡Qué grúa! Las de verdad llevan un imán con electricidad que levanta autos viejos. ¿Qué levantamos ahora?'
    }
  ],
  aton: [
    {
      id: 'molecule', name: 'Seis piezas unidas', invite: '¿Unimos seis piezas? ¡Así se unen los átomos!',
      steps: [
        step('square', 'aton', [0, 0], 'Pon un bloque verde.'),
        step('square', 'aton', [4, 0], 'Otro verde, un poco más lejos.'),
        step('long', 'foton', [1, 0, 1], 'Uno largo amarillo los une. ¡Ya son amigos!'),
        step('square', 'aero', [2, 0, 2], 'Encima, uno celeste.'),
        step('square', 'magne', [2, 0, 3], 'Otro más, rosado.'),
        step('column', 'kinetrix', [2, 0, 4], 'Y una columna roja arriba.')
      ],
      end: '¡Seis piezas juntas! Todo lo que tocas está hecho de átomos unidos, como tus bloques. Ahora sigue tú.'
    },
    {
      id: 'water', name: 'Una gotita de agua', invite: '¿Sabes de qué está hecha el agua? ¡Hagámosla!',
      steps: [
        step('long', 'kinetrix', [0, 0], 'Pon un bloque largo rojo. Es el oxígeno.'),
        step('column', 'gaia', [0, 0, 1], 'En una punta, una columna blanca. Es el hidrógeno.'),
        step('column', 'gaia', [3, 0, 1], 'Y otra blanca en la otra punta. ¡Son dos!')
      ],
      end: '¡Hicimos agua! Dos de hidrógeno y uno de oxígeno. En una gota hay muchísimas de estas, tan chicas que no se ven.'
    },
    {
      id: 'atom', name: 'Un átomo', invite: '¿Hacemos un átomo grandote, para verlo bien?',
      steps: [
        step('square', 'aton', [2, 2], 'Pon un bloque verde al medio. Es el centro del átomo.'),
        step('square', 'kinetrix', [2, 2, 1], 'Encima, uno rojo. ¡El centro es lo más pesado!'),
        step('column', 'foton', [0, 2], 'Ahora una columna amarilla a un lado.'),
        step('column', 'foton', [5, 3], 'Otra al otro lado. ¡Dan vueltas alrededor!'),
        step('column', 'foton', [3, 0], 'Otra atrás.'),
        step('column', 'foton', [2, 5], 'Y otra adelante. ¡Está completo!')
      ],
      end: '¡Un átomo! Lo chiquitito de afuera se llama electrón, y se mueve sin parar. Ahora ponle más, si quieres.'
    }
  ],
  kinetrix: [
    {
      id: 'car', name: 'Un auto', invite: '¿Hacemos un auto que anda de verdad?',
      steps: [
        step('wheels', 'kinetrix', [0, 0], 'Pon las ruedas rojas. ¡Son círculos, por eso ruedan!'),
        step('cab', 'foton', [0, 0, 1], 'Ahora la cabina amarilla. ¡Ahí va quien maneja!')
      ],
      end: '¡Ya anda! Todo lo que se mueve tiene mi energía. Toca el botón verde y sal a pasear.'
    },
    {
      id: 'truck', name: 'Un camión con carga', invite: '¿Hacemos un camión que lleva carga pesada?',
      steps: [
        step('wheels', 'hydro', [0, 0], 'Pon las ruedas azules. Es el piso del camión.'),
        step('cab', 'kinetrix', [0, 0, 1], 'La cabina roja va adelante.'),
        step('square', 'foton', [2, 0, 1], 'Atrás, una caja amarilla.'),
        step('square', 'aton', [2, 0, 2], 'Y otra caja verde encima. ¡Pesa mucho!')
      ],
      end: '¡Camión listo! Mientras más carga lleva, más energía necesita para moverse. ¡Y más cuesta frenar! ¿Manejas tú?'
    },
    {
      id: 'jump-ramp', name: 'Una pista con rampas', invite: '¿Hacemos una pista con una subida y una bajada?',
      steps: [
        step('ramp', 'foton', [0, 0, 0, 180], 'Pon una rampa amarilla. ¡Es la subida!'),
        step('long', 'kinetrix', [2, 0], 'Al lado, un bloque largo rojo. Es la parte plana.'),
        step('ramp', 'foton', [6, 0], 'Y otra rampa al final. ¡Es la bajada!')
      ],
      end: '¡Una pista! Al subir cuesta más, y al bajar se va más rápido. ¿Pones un auto en la punta?'
    }
  ],
  h2nova: [
    {
      id: 'house', name: 'Una casa con ventana', invite: '¿Hacemos una casa que usa hidrógeno?',
      steps: [
        step('window', 'h2nova', [0, 1], 'Pon una ventana turquesa. ¡Hola, vecino!'),
        step('column', 'h2nova', [0, 0], 'Atrás, una columna. Es la pared.'),
        step('column', 'h2nova', [1, 0], 'Otra columna al lado.'),
        step('ramp', 'magne', [0, 0, 2], 'Y una rampa rosada. ¡Es el techo!')
      ],
      end: '¡Qué linda casa! Con hidrógeno se puede guardar energía para la noche, cuando no hay Sol. Ahora sigue tú.'
    },
    {
      id: 'bus', name: 'Un bus limpio', invite: '¿Hacemos un bus que no ensucia el aire?',
      steps: [
        step('wheels', 'h2nova', [0, 0], 'Pon las ruedas turquesas. ¡Aquí parte el bus!'),
        step('cab', 'h2nova', [0, 0, 1], 'La cabina para el chofer.'),
        step('square', 'gaia', [2, 0, 1], 'Atrás, un bloque blanco para los pasajeros.'),
        step('square', 'aero', [2, 0, 2], 'Y arriba uno celeste. ¡Ahí guarda el hidrógeno!')
      ],
      end: '¡Todos a bordo! Este bus usa hidrógeno, y por el tubo de atrás solo sale agüita. ¡Vamos a pasear!'
    },
    {
      id: 'rocket', name: 'Un cohete', invite: '¿Hacemos un cohete? ¡Muchos vuelan con hidrógeno!',
      steps: [
        step('long', 'kinetrix', [0, 0], 'Pon un bloque largo rojo. Son los motores.'),
        step('square', 'gaia', [1, 0, 1], 'Encima, al medio, un cuadrado blanco.'),
        step('square', 'h2nova', [1, 0, 2], 'Uno turquesa. ¡Es el estanque de hidrógeno!'),
        step('square', 'gaia', [1, 0, 3], 'Otro blanco. ¡Ya casi despega!'),
        step('column', 'kinetrix', [1, 0, 4], 'Y una columna roja. ¡Es la punta!')
      ],
      end: '¡Cinco, cuatro, tres, dos, uno, despegue! El hidrógeno empuja muy fuerte al quemarse. Ahora sigue tú.'
    }
  ],
  quantum: [
    {
      id: 'portal', name: 'Un portal', invite: '¿Hacemos un portal misterioso para pasar por debajo?',
      steps: [
        step('column', 'aero', [0, 0], 'Pon una columna celeste. Es un lado del portal.'),
        step('column', 'aero', [3, 0], 'Ahora la otra columna, más lejos.'),
        step('long', 'quantum', [0, 0, 2], 'Y un bloque largo morado encima. ¡Se abrió!')
      ],
      end: '¡Un portal! En lo más chiquitito del mundo pasan cosas muy raras. ¿Quién lo cruza primero?'
    },
    {
      id: 'robot', name: 'Un robot', invite: '¿Hacemos un robot? ¡Bip, bip!',
      steps: [
        step('column', 'quantum', [1, 0], 'Pon una columna morada. Es una pierna.'),
        step('column', 'quantum', [2, 0], 'La otra pierna, al lado.'),
        step('long', 'aero', [0, 0, 2], 'Encima, uno largo celeste. ¡La panza y los brazos!'),
        step('square', 'foton', [1, 0, 3], 'Un cuadrado amarillo. ¡Es la cabeza!'),
        step('column', 'kinetrix', [1, 0, 4], 'Y una columna roja. ¡Su antena!')
      ],
      end: '¡Bip, bip! Un robot piensa con chips, y adentro de un chip trabajan los electrones. ¿Cómo se llama tu robot?'
    },
    {
      id: 'computer', name: 'Un computador', invite: '¿Hacemos un computador con teclado y pantalla?',
      steps: [
        step('long', 'quantum', [0, 0], 'Pon un bloque largo morado. Es la base.'),
        step('long', 'aero', [0, 0, 1], 'Encima, uno largo celeste. ¡Es la pantalla!'),
        step('long', 'aero', [0, 0, 2], 'Otro celeste. ¡Pantalla grande!'),
        step('long', 'gaia', [0, 3], 'Y uno largo blanco adelante. ¡Es el teclado!')
      ],
      end: '¡Computador listo! Todo lo que muestra lo hace con dos números: el cero y el uno. Ahora sigue tú.'
    }
  ],
  gaia: [
    {
      id: 'trees', name: 'Tres árboles', invite: '¿Plantamos tres árboles?',
      steps: [
        step('column', 'termo', [1, 4], 'Pon una columna naranja. Es el tronco.'),
        step('leaves', 'aton', [1, 4, 2], 'Y sus hojas verdes. ¡Un árbol!'),
        step('column', 'termo', [4, 0], 'Otro tronco, más allá.'),
        step('leaves', 'aton', [4, 0, 2], 'Sus hojas. ¡Dos árboles!'),
        step('column', 'termo', [7, 3], 'El último tronco.'),
        step('leaves', 'aton', [7, 3, 2], 'Y sus hojas. ¡Tres árboles!')
      ],
      end: '¡Un bosque! Los árboles limpian el aire, dan sombra y son la casa de los pájaros. ¿Plantas uno más?'
    },
    {
      id: 'garden', name: 'Un jardín con flores', invite: '¿Hacemos un jardín con flores para las abejas?',
      steps: [
        step('long', 'aton', [0, 0], 'Pon un bloque largo verde. Es el pasto.'),
        step('column', 'aton', [0, 0, 1], 'En una punta, una columna verde. Es el tallo.'),
        step('leaves', 'magne', [0, 0, 3], 'Hojas rosadas arriba. ¡Una flor!'),
        step('column', 'aton', [3, 0, 1], 'En la otra punta, otro tallo.'),
        step('leaves', 'foton', [3, 0, 3], 'Y pétalos amarillos. ¡Dos flores!')
      ],
      end: '¡Qué lindo jardín! Las abejas llevan el polvito de flor en flor, y así nacen las frutas. ¿Qué más plantamos?'
    },
    {
      id: 'eco-house', name: 'Una casa verde', invite: '¿Hacemos una casa que cuida la Tierra?',
      steps: [
        step('long', 'gaia', [0, 0], 'Pon un bloque largo blanco. Es la casa.'),
        step('long', 'gaia', [0, 0, 1], 'Otro largo blanco encima.'),
        step('ramp', 'hydro', [0, 0, 2], 'Una rampa azul. ¡Un panel que usa el Sol!'),
        step('square', 'aton', [2, 0, 2], 'Al lado, un cuadrado verde. ¡Pasto en el techo!'),
        step('column', 'termo', [6, 0], 'Afuera, un tronco.'),
        step('leaves', 'aton', [6, 0, 2], 'Y sus hojas. ¡Un árbol para la casa!')
      ],
      end: '¡Una casa verde! Usa el Sol, junta la lluvia y tiene sombra. Todas las energías trabajan juntas. Ahora sigue tú.'
    }
  ],
  city: [
    {
      id: 'buildings', name: 'Tres edificios', invite: '¿Hacemos tres edificios para la ciudad?',
      steps: [
        step('square', 'hydro', [0, 0], 'Pon un bloque azul. Es el primer edificio.'),
        step('square', 'hydro', [0, 0, 1], 'Otro azul encima. ¡Dos pisos!'),
        step('square', 'magne', [4, 0], 'Al lado, uno rosado. ¡Otro edificio!'),
        step('square', 'magne', [4, 0, 1], 'Encima, otro rosado.'),
        step('square', 'foton', [8, 0], 'Ahora uno amarillo. ¡El tercero!'),
        step('square', 'foton', [8, 0, 1], 'Y su segundo piso. ¡Listo!')
      ],
      end: '¡Tres edificios! Adentro hay luces, ascensores y refrigeradores. ¡Cuánta electricidad! ¿Quién vive ahí?'
    },
    {
      id: 'traffic-light', name: 'Un semáforo', invite: '¿Hacemos un semáforo para los autos?',
      steps: [
        step('column', 'quantum', [0, 0], 'Pon una columna morada. Es el poste.'),
        step('square', 'aton', [0, 0, 2], 'Encima, un bloque verde. ¡Verde, avanzar!'),
        step('square', 'foton', [0, 0, 3], 'Ahora uno amarillo. ¡Cuidado!'),
        step('square', 'kinetrix', [0, 0, 4], 'Y uno rojo arriba. ¡Rojo, parar!')
      ],
      end: '¡Semáforo listo! Rojo, parar. Verde, avanzar. Y siempre cruzamos de la mano. Funciona con electricidad.'
    },
    {
      id: 'lamp', name: 'Un farol', invite: '¿Hacemos un farol para que la calle no esté oscura?',
      steps: [
        step('square', 'quantum', [0, 0], 'Pon un bloque cuadrado morado. Es el pie del farol.'),
        step('column', 'quantum', [0, 0, 1], 'Encima, una columna morada.'),
        step('column', 'quantum', [0, 0, 3], 'Otra columna. ¡Bien alto!'),
        step('square', 'foton', [0, 0, 5], 'Y un bloque amarillo arriba. ¡Es la luz!')
      ],
      end: '¡Se hizo la luz! Toca el botón de la luna y mira cómo brilla de noche. Ahora ponle otro al lado.'
    }
  ]
};

/** Para mirar cuánto, cuántos y cómo se repite. Las guía ENERGY en cualquier mundo. */
export const NUMBER_BUILDS: readonly TogetherBuild[] = [
  {
    id: 'halves', name: 'Dos cuadrados hacen un largo', invite: '¿Cuántos cuadrados caben en uno largo? ¡Probemos!',
    steps: [
      step('long', 'foton', [0, 0], 'Pon un bloque largo amarillo.'),
      step('square', 'hydro', [0, 0, 1], 'Encima, en una punta, un cuadrado azul.'),
      step('square', 'kinetrix', [2, 0, 1], 'Y un cuadrado rojo al lado. ¡Mira si cabe!')
    ],
    end: '¡Caben justo! Uno largo mide lo mismo que dos cuadrados. ¿Y dos largos? ¡Prueba tú!'
  },
  {
    id: 'pattern', name: 'Colores que se repiten', invite: '¿Jugamos a que los colores se repiten?',
    steps: [
      step('square', 'foton', [0, 0], 'Primero, un cuadrado amarillo.'),
      step('square', 'hydro', [2, 0], 'Al lado, uno azul.'),
      step('square', 'foton', [4, 0], 'Otra vez amarillo.'),
      step('square', 'hydro', [6, 0], 'Amarillo, azul, amarillo... ¡Ahora toca azul!'),
      step('square', 'foton', [8, 0], '¿Y ahora cuál sigue? ¡Amarillo!')
    ],
    end: '¡Hiciste un patrón! Amarillo, azul, amarillo, azul. Se puede seguir para siempre. ¿Inventas uno tú?'
  },
  {
    id: 'pyramid', name: 'Una pirámide', invite: '¿Hacemos una pirámide? Lo grande va abajo y lo chico, arriba.',
    steps: [
      step('long', 'termo', [0, 0], 'Pon un bloque largo naranjo.'),
      step('long', 'termo', [0, 2], 'Otro largo al lado. ¡Es lo más grande!'),
      step('long', 'foton', [0, 1, 1], 'Encima, uno largo. Es el mediano.'),
      step('square', 'kinetrix', [1, 1, 2], 'Ahora un cuadrado. ¡Es más chico!'),
      step('column', 'gaia', [1, 1, 3], 'Y una columna en la punta. ¡Lo más chiquito!')
    ],
    end: '¡Una pirámide! Abajo va lo grande y arriba lo chico. Así no se cae.'
  },
  {
    id: 'mirror', name: 'Una mariposa', invite: '¿Hacemos una mariposa, igual de los dos lados?',
    steps: [
      step('long', 'quantum', [4, 0, 0, 90], 'Pon un bloque largo morado. Es el cuerpo.'),
      step('long', 'magne', [0, 0], 'A un lado, un bloque largo rosado. ¡Es un ala!'),
      step('long', 'magne', [6, 0], 'Y otro igual al otro lado.'),
      step('square', 'aero', [2, 2], 'Abajo, un cuadrado celeste.'),
      step('square', 'aero', [6, 2], '¿Y qué falta al otro lado? ¡Otro celeste!')
    ],
    end: '¡Una mariposa! Los dos lados son iguales, como en un espejo. Tu cuerpo también es así. ¡Mírate las manos!'
  }
];

/** Las piezas donde van de verdad, empezando en `at`. Las copas quedan centradas en su tronco. */
export function toBlocks(build: Pick<TogetherBuild, 'id' | 'steps'>, at: { x: number; y: number } = { x: 0, y: 0 }): BlockInstance[] {
  const placed: BlockInstance[] = [];
  build.steps.forEach(({ piece, color, x, y, z, rotation }, i) => {
    const spot = { x: at.x + x, y: at.y + y, z };
    const trunk = fitOnTrunk({ definitionId: piece, x: spot.x, y: spot.y, rotation, blocks: placed, columns: 400, rows: 400 });
    placed.push({
      instanceId: `guide-${build.id}-${i}`, blockDefinitionId: piece, colorId: color, rotation, ...spot, ...trunk, zIndex: i, createdAt: 0, updatedAt: 0
    });
  });
  return placed;
}

export const getBuilds = (worldId: string): readonly TogetherBuild[] => TOGETHER[worldId] ?? [];
/** La que completa la idea del mundo. */
export const getIdeaBuild = (worldId: string): TogetherBuild | undefined => getBuilds(worldId)[worldId === 'foton' ? 1 : 0];

/** Su foto, hecha con `figurePhoto.ts`. Si la construcción cambia, hay que sacarla de nuevo. */
export const getBuildPhoto = (build: TogetherBuild): string => `juntos/${build.id}-${getMark(toBlocks(build))}.webp`;

/** Todo lo que se dice en una construcción, con el nombre de su grabación. */
export const getBuildLines = ({ id, invite, steps, end }: TogetherBuild): { invite: Line; steps: Line[]; end: Line } => ({
  invite: { key: `${id}-invite`, text: invite },
  steps: steps.map(({ text }, i) => ({ key: `${id}-${i + 1}`, text })),
  end: { key: `${id}-end`, text: end }
});
