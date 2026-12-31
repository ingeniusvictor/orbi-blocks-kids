# Documento de diseño del juego

**Lema:** Construye tu universo. **Promesa:** Diez energías. Infinitas construcciones.

**Origen:** Máximo, de cuatro años, construyendo aviones, trenes y casas con sus maxi bloques.

**Filosofía:** fácil de aprender a los cuatro años, suficientemente profundo para disfrutarlo durante toda la vida.

## El ciclo

| Paso | Hoy (HECHO VERIFICADO) | Meta (PROPUESTA) |
|---|---|---|
| Imagina | 11 mundos completos y 86 piezas | Bandeja corta de piezas sugeridas |
| Construye | Constructor 3D con encaje y giro de 45° | Tocar, arrastrar y soltar con una mano |
| Dale vida | ¡A rodar! y ¡A volar!; las figuras responden al tocarlas; día y noche; vecinos en las casas | Mecanismos y más energías |
| Juega y explora | Pasear y conducir por mundos completos, con cámara de seguimiento | Mundos con más cosas que hacer |
| Mejora | Guardado y galería | Volver de jugar a construir en un toque |

El juego no tiene cuatro modos. Es un solo constructor que crece.

## El multiverso (VALIDADO en el código)

Desde la portada se viaja a once mundos. ENERGY, el protagonista dorado de ORBI Energy Swarm, está en el centro. Dentro de cada mundo se hace lo mismo de siempre, construir libremente, y hay además una idea opcional:

| Mundo | Idea | Se reconoce cuando |
|---|---|---|
| FOTON | Una torre hasta el sol | Llega a 5 pisos |
| HYDRO | Un puente | Una pieza apoya en sus dos puntas con aire debajo |
| AERO | Una escalera a las nubes | Hay escalones de 1, 2 y 3 pisos |
| TERMO | Un volcán | Mide 3 pisos y arriba tiene el color TERMO |
| MAGNE | Dos torres iguales | Miden lo mismo, 3 pisos o más |
| ATON | Un átomo grande | Seis piezas unidas |
| KINETRIX | Un auto que ande | Se puede conducir y tiene algo encima de las ruedas |
| H2NOVA | Una casa | Tiene ventana y techo inclinado encima |
| QUANTUM | Un portal | Se pasa por debajo, a 2 pisos de alto |
| GAIA | Tres árboles | Hay tres copas |
| Block City | Tres edificios | Hay tres construcciones de 2 pisos o más |

Todas se logran con las ocho piezas del Pequeño constructor y de más de una manera. Encender el núcleo no abre ni regala nada.

### Mundos enteros

- **Todo el suelo es para construir**, también las calles, los ríos y la lava. El paisaje se aparta donde se pone una pieza.
- **Block City es el punto de partida.** No se ofrece ninguna mesa; las antiguas solo abren lo que se guardó en ellas.
- **Un héroe** de la energía recibe a quien llega, vuela por su mundo y mira lo que se construye. Nueve son los modelos del director; [falta GAIA](HEROES.md).
- **Cada héroe enseña su energía** al tocarlo, en cuatro ventanas con dibujos y su propia voz.
- **Los vecinos** llegan cuando hay una casa con puerta. Pasean y a veces piden algo con un dibujo, sin reloj ni premio.

**Límites actuales:** el paisaje y los héroes no son sólidos, así que ENERGY y los autos los atraviesan.

## Complejidad adaptable

No son modos ni restricciones por edad. Un adulto la ajusta y cualquiera puede cambiarla.

| Nivel | Qué se ve |
|---|---|
| Pequeño constructor | 8 piezas grandes, 10 colores, girar, borrar y deshacer. Sin texto obligatorio ni ejes X/Y/Z |
| Constructor explorador | Todas las familias, guías, vehículos y mecanismos simples |
| Avanzado y familiar | Ejes, precisión, conjuntos y proyectos grandes |

**VALIDADO** con pruebas y toques simulados en Chrome: Pequeño constructor y el cambio al taller completo. **PROPUESTA:** separar Explorador de Avanzado; hoy el taller completo reúne ambos. **HIPÓTESIS:** un niño de cuatro años coloca cinco piezas sin ayuda; falta verlo jugar.

Las ocho piezas son bloque cuadrado, bloque largo, columna, rampa, ventana, copa de árbol, chasis y cabina. Alcanzan para una casa, un árbol, una torre y un auto que anda.

## Living Builds: ¡A rodar!

**VALIDADO** con pruebas y jugando en Chrome, con teclado y con dos dedos simulados:

1. El niño construye con un chasis, o con un cuerpo y tres o más ruedas sueltas pegadas a sus costados.
2. Aparece **¡A rodar!** Si hay varios vehículos, se conduce el seleccionado o el que tiene más piezas.
3. Cuatro botones grandes: doblar, avanzar y retroceder. Al soltar, frena solo.
4. Contra el borde o contra otra construcción rebota suave. No se cae, no vuelca y no rompe nada.
5. 🧱 devuelve cada pieza a su lugar exacto y la cámara a la vista anterior.

La trompa curva indica cuál es el frente. Los vagones enganchados siguen a la locomotora. Con movimiento reducido, la cámara acompaña sin girar.

**Límites conocidos (HECHO VERIFICADO):**

- Los adornos de los mundos (casas, fuentes, tuberías) no son obstáculos: el auto los atraviesa.
- Una pieza vecina que solo está al lado, sin encajar, se queda en la mesa.
- Con una construcción grande a la vista, en Intel UHD baja de 60 FPS (ver arquitectura).

**Sin verificar:** que un niño lo logre sin ayuda, una tableta real y el sonido escuchado por una persona.

## ¡A volar! (VALIDADO en el código)

1. **Vuela** lo que tiene alas y cabina, fuselaje o hélice; lo que tiene cabina y un rotor encima; y una torre angosta con tres rampas a sus pies.
2. **Un disco dirige y dos botones suben y bajan.** El avión corre, despega solo y sigue avanzando; el helicóptero y el cohete se quedan flotando.
3. **No se puede chocar.** Sube por encima de lo que tenga delante y dobla solo en el borde del mundo.
4. **Bajar siempre termina bien:** busca el lugar despejado más cercano y se posa. En el suelo aparece «Bajarse».
5. **El cohete llega al espacio**, con estrellas y planetas de las energías.

**Límites actuales:** entre dos naves en el aire no hay choque porque vuela una a la vez.

**Sin verificar:** que un niño lo logre sin ayuda, una tableta real y los sonidos escuchados por una persona.

## Pasear con ENERGY (VALIDADO en el código)

Construir, visitar lo construido, ver qué falta y volver a construir. ENERGY saluda al llegar y espera.

- **Un pulgar camina y el otro salta.** Un bloque de un piso se sube solo; una pared de dos lo detiene.
- **Mantener el salto lo hace flotar**, hasta tres pisos por encima de lo más alto.
- **Las puertas se abren solas** y, si llega un poco corrido, el juego lo acomoda.
- **No hay enemigos, vidas ni caídas.**

**Límites actuales:** los adornos de Block City y de los mundos no son sólidos; los vehículos están quietos durante el paseo, salvo el que ENERGY conduce.

**HIPÓTESIS:** un niño de cuatro años maneja el disco y el salto sin explicación. Falta verlo jugar.

## Chispas escondidas (VALIDADO en el código)

Un motivo para mirar detrás y dentro de lo que uno mismo construyó.

- **Qué se busca** se ve sin leer: arriba está el icono de la energía de ese mundo, con una lupa.
- **Siempre se llega caminando.** Si el niño se pierde, un toque muestra el camino con luces. Quedarse quieto no apura.
- **La chispa se ríe** al tenerlo cerca y, una vez encontrada, lo acompaña el resto del paseo.
- **En el mapa** se la ve jugar sobre su isla. No abre ni cierra nada.

**HIPÓTESIS:** el icono con lupa se entiende sin explicación. Falta verlo con un niño.

## Energías (PROPUESTA)

Las diez son canon e ilimitadas. Podrían añadir vida opcional al dar ▶: FOTON ilumina, KINETRIX impulsa, AERO sopla, HYDRO ondula, GAIA hace brotar. Elegir color por gusto nunca debe penalizar.

## Lo que no haremos

Vidas, temporizadores, rachas, recompensas por volver, combate obligatorio, monedas ni piezas bloqueadas.
