# Informe de regresión de RECOVERY-01

Comparación entre `6a38e81` y `recovery/recovery-01-baseline`.

| Comprobación | Antes | Ahora |
|---|---|---|
| Pruebas que pasan | 468 de 497 | **547 de 547** |
| TypeScript | Pasa | Pasa |
| ESLint | 0 errores, 4 advertencias | 0 errores, las mismas 4 advertencias |
| Compilación | Pasa | Pasa |
| Piezas en catálogo | 86 | 86, mismos identificadores |
| Errores de consola en las pruebas de juego | 0 | 0 |

## Prueba existente modificada

Una sola: el caso 13 de `educationalCatalog.test.ts`. Esperaba un giro contrario al que se dibuja. Se lanzaron rayos contra la malla real y la lógica nueva coincidió en 28 de 28 casos; la anterior fallaba en 6 piezas a 90° (EDU-N05, N06, N10, N11, N12 y N13). La justificación está en el propio archivo. No se eliminó ni desactivó ninguna prueba.

## Regresión propia, detectada y corregida

La primera versión de las colisiones exactas hizo las pausas hasta **1,9 veces más largas** que en el original (con 200 piezas, de 2,3 s a 4,5 s). Se detectó al medir, no con las pruebas. La causa era doble: se recalculaban perfiles y encajes sin necesidad, y ya antes se redibujaba todo en cada paso. Tras corregirlo, las pausas quedaron muy por debajo del original. Para confirmar que no cambió ningún resultado, se comparó con el código previo en 400 escenas al azar y en los perfiles de todo el catálogo: idénticos. Esa comparación fue puntual y no queda en el repositorio.

## Cambios de comportamiento visibles

| Cambio | Motivo |
|---|---|
| Los mundos se ven más claros y coloridos | Se aplica por fin el color diseñado, con menos niebla |
| Los paneles técnicos están ocultos | Se activan en Adultos → Herramientas avanzadas, o con `?dev=1` |
| La etiqueta con la medida de la mesa está en esas herramientas | Tapaba dos mundos |
| Las piezas inclinadas suben hasta apoyarse | Antes atravesaban la mesa |

## Creaciones guardadas

No cambian de lugar al abrir ni al guardar. Las piezas que ya estaban superpuestas se conservan y pueden separarse. **No recuperable:** las creaciones que el error antiguo ya desplazó antes de esta versión.

## Sin verificar

Tableta o teléfono reales, Safari y Firefox, sonido escuchado por una persona, sesiones de más de unos minutos y uso por un niño.

## Pequeño constructor

**HECHO VERIFICADO** en Chrome con toques simulados, a 390x844, 844x390, 768x1024 y 1280x800:

- Colocar tocando la mesa, con ✔ y arrastrando desde la bandeja; girar, borrar, deshacer, pellizcar y conducir. Cero errores de consola.
- Todos los botones visibles miden 48 px o más y caben en la pantalla.
- Cambiar de nivel conserva la creación.
- 609 pruebas en verde: las 585 anteriores sin modificar y 24 nuevas.

Con 600 piezas en Intel UHD y 1280x800, el nivel da 24 FPS y el taller completo 32: la mesa ocupa más pantalla. Es una sola medición por nivel.

Evidencia: [móvil](evidencia/pequeno-constructor-movil.jpg), [ciudad](evidencia/pequeno-constructor-ciudad.jpg).

**Sin verificar:** una tableta real y Máximo jugando.

## Cierre de seguridad

**HECHO VERIFICADO** en Chrome sobre la versión compilada, a 390x844 y 1280x800:

- Todas las peticiones fueron al propio juego. Un intento de conexión externa quedó bloqueado.
- Con la escritura cancelada a propósito apareció **No se guardó** y la pieza no estaba en disco. Al restaurarla y reintentar, quedó guardada y el aviso desapareció. [Captura](evidencia/aviso-no-guardado.jpg).
- `npm audit`: de 25 avisos a 0.
- 620 pruebas en verde, 11 nuevas y ninguna anterior modificada. Una prueba previa esperaba «Guardado» en un entorno sin IndexedDB, que era el defecto corregido; se añadió ese almacenamiento al entorno (`src/tests/setup.ts`), como lo tiene un navegador.

**Sin verificar:** un disco lleno de verdad (se simuló cancelando la escritura), Safari, Firefox y `npm run tableta` desde una tableta.

## Tacto y sonido

**HECHO VERIFICADO** en Chrome, con la gráfica Intel UHD a 1280x800:

| 600 piezas | Antes | Ahora |
|---|---|---|
| Mesa clásica, explorador | 33 FPS | 39 FPS |
| Block City, explorador | 40 FPS | 41 FPS |
| Mesa clásica, pequeño constructor | 24 FPS | 24 FPS |

- Color de las diez energías, de frente y desde arriba: ningún canal cambia más de 7 puntos de 255. Al girar alrededor, las tapas conservan su color. [Antes y después](evidencia/tacto-antes-despues.jpg).
- El clic llega unos 0,17 s después de tocar, medido en la versión de desarrollo: 0,08 s son la caída.
- Doce encajes a la vez llegan a 0,78 de volumen máximo sobre 1.
- Conducir, arrastrar y girar la cámara conservan sombra y color. 635 pruebas en verde, 15 nuevas y ninguna anterior modificada.

**Sin verificar:** cómo suena para una persona, su volumen en una tableta y la prueba a ciegas de la hoja de ruta.

## Multiverso

**HECHO VERIFICADO** en Chrome, con la gráfica Intel UHD a 1280x800. Los dos valores de cada fila se midieron seguidos, en la misma sesión:

| Escena | Antes | Ahora |
|---|---|---|
| Mesa clásica, 600 piezas, explorador | 25,5 FPS | 26,4 FPS |
| GAIA, 50 piezas | 60 FPS | 60 FPS |
| TERMO, 50 piezas | 60 FPS | 60 FPS |
| Portada y multiverso | No existían | 60 FPS, también a 800x1280 |

El equipo estaba más cargado que en la medición anterior (39 FPS con 600 piezas), así que solo vale comparar las columnas entre sí.

- Se viajó a los once mundos. En la versión compilada, a 390x844 y con toques, se completó la misión de FOTON: cinco toques en el mismo punto dieron una torre recta y el núcleo quedó encendido en el mapa.
- En KINETRIX se armó un auto con toques, se completó la misión y se condujo.
- Probado a 390x844, 844x390, 820x1180, 1024x768 y 1280x800, y con «reducir movimiento». Sin errores de consola y sin conexiones externas.
- 672 pruebas en verde, 37 nuevas y ninguna anterior modificada. Cero avisos en `npm audit`.

**Sin verificar:** Vercel (los archivos están listos, pero no se ha publicado), una tableta real, Safari, Firefox y que Máximo entienda los dibujos sin ayuda.

## Pasear con ENERGY

**HECHO VERIFICADO** en Chrome, con teclado y con toques simulados, a 390x844, 844x390, 1024x768 y 1280x800:

- ENERGY subió una escalera de cuatro pisos sin saltar, flotó hasta un techo, abrió una puerta, entró en la casa y salió. [Capturas](evidencia/paseo-con-energy.jpg).
- Al volver, la creación guardada tenía las mismas piezas y nada quedó oculto. Sin errores de consola.
- Conducir sigue funcionando igual.
- Empezar el paseo con 600 piezas tarda entre 0,25 y 0,4 s.

**Fluidez, sin conclusión absoluta.** El equipo funcionaba con batería y rendía menos de la mitad que en las mediciones anteriores. En la gráfica Intel, a 1280x800, dentro de la misma sesión:

| Piezas | Construyendo | Paseo quieto | Caminando | Flotando |
|---|---|---|---|---|
| 600 | 12 FPS | 16 a 18 FPS | 15 FPS | 9 FPS |
| 60 | 30 a 34 FPS | 24 FPS | 40 FPS, caminando y flotando a la vez | |

El cálculo del personaje no aparece entre lo más costoso: el límite es la gráfica. Hay que repetir la medición con el equipo enchufado.

**Pruebas:** 695, 23 nuevas y ninguna anterior modificada. En la ejecución completa, con batería y en paralelo, dos pruebas lentas anteriores superaron su límite de 5 s; repetidas solas, pasaron. Cero avisos en `npm audit`.

**Defectos anteriores encontrados** (corregidos después, ver «Cabina y puerta»): la «Puerta Arquitectónica 2x1x3» (`HABITAT-01`) mide 3 pisos, pero está registrada con 1 y se dibuja hundida en la mesa. La cabina del auto (`motion-06`) se dibuja como una puerta. Corregirlas cambia piezas de creaciones guardadas y necesita una migración.

**Sin verificar:** una tableta real, Safari, Firefox, cómo suenan los pasos y que Máximo lo maneje sin ayuda.

## Cabina y puerta

**HECHO VERIFICADO** en Chrome, a 1024x640, 1024x768 y 1280x800, sin errores de consola:

- El auto armado con toques en KINETRIX lleva su cabina con ventanas, completa la misión y se conduce. El tren también se ve entero. [Antes y después](evidencia/cabina-y-puerta.jpg).
- La puerta `HABITAT-01` queda sobre la mesa, encaja bajo un techo puesto a tres pisos y ENERGY la cruza.
- Al abrir un proyecto con dos puertas antiguas, la que tenía sitio creció y la que tenía una pieza encima conservó su medida. Todas las posiciones quedaron iguales.

**Causa:** la cabina usaba la plantilla de la puerta, y su dibujo propio existía pero nunca se alcanzaba. La puerta declaraba una altura «custom» que el catálogo convertía en un piso.

**Pruebas:** 706, 11 nuevas y ninguna anterior modificada. Cero avisos en `npm audit`.

**Límites conocidos:** el cuerpo de los chasis se dibuja más bajo que su piso, así que queda una rendija bajo cualquier pieza que se les pone encima. Una puerta antigua que conserva su medida sigue viéndose hundida; se arregla borrándola y poniendo una nueva.

## Chispas escondidas

**HECHO VERIFICADO** en Chrome, a 1024x640, 844x390 y 390x844, sin errores de consola:

- Con el teclado y siguiendo solo las luces, ENERGY encontró a GAIA y a TERMO, incluso subiendo la escalera hasta el techo de una casa. Quedaron guardadas y la creación no cambió. [Capturas](evidencia/chispas-escondidas.jpg).
- Las diez chispas se ven en el mapa. Construir un auto con toques y conducirlo sigue funcionando.
- En 45 creaciones al azar y seis paseos por cada una, los 270 escondites se alcanzaron caminando.

**Fluidez**, con 600 piezas en GAIA, gráfica Intel a 1280x800 y el equipo a batería. Dos medidas de cada versión compilada, alternadas:

| Paseo | Sin chispa | Con chispa |
|---|---|---|
| Quieto | 15,2 y 14,5 FPS | 14,7 y 16,6 FPS |
| Caminando y flotando | 9,2 y 9,2 FPS | 9,0 y 9,9 FPS |
| Empezar el paseo | 469 y 570 ms | 609 y 610 ms |

La chispa no cambia la fluidez, pero 600 piezas siguen siendo demasiadas para esta gráfica a batería. Falta medir con el equipo enchufado.

**Pruebas:** 737, 31 nuevas y ninguna anterior modificada. En la ejecución completa, a batería y en paralelo, una prueba lenta anterior superó su límite de 5 s; repetida sola, pasó. Cero avisos en `npm audit`.

**Sin verificar:** una tableta real, Safari, Firefox, cómo suena la risita y que Máximo entienda el botón de la lupa sin ayuda.

## Versión web publicada, 25-12-2026

**HECHO VERIFICADO** en Chrome, sobre la dirección pública de Vercel y sin sesión iniciada (`feature/hidden-sparks`, `fd9e168`):

- El archivo principal es idéntico al compilado desde una copia limpia del repositorio. Las cabeceras de `vercel.json` se aplican.
- Se construyó un auto con toques y se condujo. Siguiendo las luces, ENERGY encontró a GAIA y a TERMO. Las creaciones no cambiaron.
- Cero errores de consola en esas pruebas. En la del auto, además, cero conexiones a otros sitios.
- `main` no compila en Vercel: `eslint-plugin-react` no admite ESLint 10. Las ramas nuevas ya no lo usan.

**Sin verificar:** tableta real, Safari y Firefox.

## Árboles derechos

Encontrado por el director al jugar en la web publicada: la copa quedaba corrida respecto a su columna.

**HECHO VERIFICADO** en Chrome con toques, a 1024x768 y 390x844, sobre una mesa igual a la suya: la copa queda centrada al tocar y al arrastrar, admite otra copa encima, y se conserva al deshacer, guardar y volver a abrir. Cero errores de consola. [Captura](evidencia/arboles-centrados.jpg).

**Pruebas:** 757, 20 nuevas y ninguna anterior modificada. La prueba lenta de siempre superó su límite de 5 s en la ejecución en paralelo; repetida sola, pasó.

**Límites:** pegada al borde de la mesa, la copa no se centra, porque saldría de ella. La otra copa del catálogo completo (`NATURE-02`) se centra en un botón, así que sobre una base de 2x2 queda corrida; no se ha cambiado.

## Mundos enteros

**HECHO VERIFICADO** en Chrome con la compilación de producción y cero errores de consola:

- Los once mundos se abren, se ven completos y se pasean. [Capturas](evidencia/mundos-enteros.jpg).
- Con toques, a 1024x768 y 390x844: una creación de la mesa de 32x24 se abre centrada, se construye en el centro y lejos, y se conserva al volver a abrir.
- Al pasar a Block City, la creación viaja entera. Una demasiado grande para la Mesa ORBI se queda en su mundo, con aviso.
- Un auto guardado en la Block City de 48x32 se conduce por las calles nuevas y vuelve a su lugar.
- Un GLB de prueba, con textura y animación, se carga bajo la política de seguridad real. Si el archivo no existe, queda la figura de bloques.

**Encontrado y corregido durante la prueba:** tocar el suelo de un mundo no colocaba la pieza, porque el toque se buscaba en el tablero que ya no existe.

**Pruebas:** 809, todas pasan. 52 nuevas. Se modificó una anterior: `globalDeleteKey` buscaba el botón «Mesa», retirado por petición del director, y ahora busca «Mesa ORBI». El armado de escenas de `sparks` admite otras medidas de suelo; sus comprobaciones no cambian.

**Límites:** el paisaje y los héroes no son sólidos. El panel «Distrito & Chunks» no aparece en Block City, porque revisaba los trozos del tablero antiguo.

**Sin verificar:** los GLB reales, una tableta real, Safari, Firefox y que Máximo se oriente en un espacio tan grande.

**Publicado en la web el 26-12-2026** (`feature/hidden-sparks`, `0955931`). **HECHO VERIFICADO** en Chrome sobre la dirección pública, con un perfil limpio y cero errores de consola: el archivo principal es idéntico al probado, una creación antigua se abre en la «Mesa» retirada y otra en GAIA, ENERGY pasea y una creación nueva empieza en la Mesa ORBI.

## Empezar en Block City

**HECHO VERIFICADO** en Chrome con toques, con la compilación de producción, a 1024x768 y 390x844 y cero errores de consola:

- «¡A construir!» abre Block City, se coloca una pieza y ENERGY pasea. La bandeja aparece en 1,3 s y la ciudad, con el suelo vacío, va a 60 fps (Intel UHD, una medición).
- Una creación guardada en la Mesa ORBI, con piezas en dos esquinas, se abre en ella sin cambios y pasa entera a Block City.
- La lista de mundos no ofrece ninguna mesa, salvo que se esté en una.

**Pruebas:** 810, todas pasan. Se modificaron las que comprobaban lo que el director pidió cambiar: dónde se empieza (`wholeWorld`), el botón «Mesa ORBI» y el texto «Agregar a Mesa» (`globalDeleteKey`), y el título «¿Vaciar la Mesa?» (`components`).

**Sin verificar:** una tableta real.

**Publicado en la web el 26-12-2026** (`feature/hidden-sparks`, `4783ffe`). **HECHO VERIFICADO** en Chrome sobre la dirección pública, a 1024x768, con un perfil limpio y cero errores de consola: el archivo principal es idéntico al probado y se repitió allí el mismo recorrido.

## Los héroes ORBI

**HECHO VERIFICADO** en Chrome con la compilación de producción y cero errores de consola: los ocho modelos cargan, miran al frente, se apoyan en su pedestal y coinciden con las imágenes de referencia del director. GAIA conserva su figura de bloques.

**Fluidez** (Intel UHD, 1280x800, 200 piezas, una medición): TERMO 40 fps construyendo y 38 paseando, frente a 43 y 42 sin el modelo; HYDRO 40 y 41, frente a 43 y 45.

**Encontrado y corregido durante la prueba:** los modelos se veían casi negros, y sus texturas no se liberaban al salir del mundo.

**Pruebas:** 812, todas pasan. 2 nuevas y ninguna anterior modificada.

**Sin verificar:** una tableta real y la descarga con una conexión lenta.

**Publicado en la web el 26-12-2026** (`feature/hidden-sparks`, `8e4dfa7`), con el visto bueno del director a que los modelos sean descargables. **HECHO VERIFICADO** sobre la dirección pública: el archivo principal y los ocho modelos son idénticos a los probados, y los ocho aparecen en su mundo sin errores de consola.

## FOTON enseña su energía (piloto)

**HECHO VERIFICADO** en Chrome con toques, con la compilación de producción, a 1024x768, 390x844 y 844x390, y cero errores de consola:

- Se abre con el botón o tocando a FOTON, también durante la llegada. Arrastrar desde él solo mueve la cámara, y con una pieza en la mano se construye.
- Las tres ventanas avanzan, vuelven y se cierran; la cámara regresa y la creación no cambia.
- El juego pide decir las tres frases con una voz en español instalada en este PC y descarta las que usan internet.

**Pruebas:** 820, todas pasan. 8 nuevas y ninguna anterior modificada.

**Sin verificar:** cómo suena la voz al oído, qué voz trae una tableta real y si un niño de 4 años lo entiende.

## Llegar volando

**HECHO VERIFICADO** en Chrome con la compilación de producción y cero errores de consola, a 1024x768 y 390x844: el vuelo muestra Block City y FOTON enteros, saluda el héroe y termina en la vista de construir. Dura 5,5 s; un toque lo salta y no coloca nada.

**Fluidez** (Intel UHD, 1280x800, una medición): 60 fps en Block City y 56 en FOTON durante el vuelo.

**Encontrado y corregido durante la prueba:** el vuelo aceleraba de golpe en un tramo, y fallaba si la pantalla aún no tenía tamaño.

**Pruebas:** 832, todas pasan. 12 nuevas: en cada mundo el vuelo empieza viéndolo entero, no atraviesa edificios ni héroes y termina donde debe. Ninguna anterior modificada.

**Sin verificar:** una tableta real.

## Héroes vivos y vecinos

**HECHO VERIFICADO** en Chrome, con cero errores de consola, en pantallas de 390x780 a 1280x720:

- Los héroes despegan, vuelan, miran, acompañan al pasear y al volar, y vuelven a enseñar al tocarlos. En una prueba de 90 segundos simulados estuvo a la vista el 97 % del tiempo que pasó en el aire.
- Se vieron ocho de las once lecciones con su héroe hablando, y los 33 dibujos. En la compilación de producción sonaron las grabaciones, sin ninguna conexión externa.
- Una casa trae un vecino; pidió un árbol, se puso desde el estante y dio las gracias.
- En una ciudad de 3.429 piezas, el héroe y los vecinos usan menos de 0,1 ms por cuadro, sin contar el dibujo.
- Un camión hecho a mano se guardó en «Mis figuras», siguió ahí al recargar y se pudo volver a poner.

**Voces:** un programa que transcribe audio entendió las frases con menos de 7 % de error en cada personaje revisado.

**Encontrado y corregido durante la prueba:** al hablar, el héroe quedaba fuera de la pantalla en un teléfono y tapado si había un edificio delante.

**Sin verificar:** cómo suenan las voces al oído, la fluidez en una tableta real y si un niño de 4 años sigue las lecciones.

