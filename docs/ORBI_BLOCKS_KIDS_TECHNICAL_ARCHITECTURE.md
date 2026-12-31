# Arquitectura técnica

Describe el código real. Salvo indicación, todo es **HECHO VERIFICADO**.

## Capas

```
app/App.tsx                       Navegación entre inicio, taller, galería y adultos
features/home                     Inicio y candado de adultos
features/builder/WorkstationView  Taller: estado, historial, paneles y guardado
features/builder/components/BuilderCanvas3D  Escena Three.js, cámara y punteros
features/builder/engine           Reglas de construcción
  pieceTransform.ts               Transformación única de una pieza (sin Three.js)
  builderEngine3D.ts              Perfiles, colisiones, apoyo, mover y girar
  physicalValidator.ts            Conectores, encaje e integridad
  pieceMeshPrototype.ts           Geometría fusionada y compartida entre piezas iguales
  snapMotion.ts                   Caída y asiento de una pieza recién puesta; solo mueve el dibujo
  toyShine.ts                     Reflejos de las piezas, sin iluminarlas
  tableSun.ts                     Sol fijo cuya sombra cubre la mesa entera
features/builder/worlds           Mundos, Block City y ambiente (worldAtmosphere.ts)
features/livingBuilds             Construcciones vivas (interruptor en featureFlag.ts)
features/littleBuilder            Nivel Pequeño constructor (interruptor en builderLevel.ts)
  vehicleAssembly.ts              Reconoce vehículos y trenes. Solo lee piezas
  driveSimulation.ts              Conducción determinista a 120 pasos por segundo
  vehicleRig.ts                   Mueve los dibujos y la cámara, y los devuelve a su sitio
  DriveControls.tsx               Mandos táctiles y de teclado
data                              Catálogos de piezas, colores y fondos
shared/persistence                IndexedDB y almacenamiento seguro
shared/audio/SoundManager         Sonido sintetizado
```

### Pasear con ENERGY (`features/explorer`, interruptor en `featureFlag.ts`)

- `walkWorld.ts` lee los triángulos dibujados y los guarda como tramos sólidos en columnas de un cuarto de casilla. Cada forma se lee una sola vez.
- `walkSimulation.ts` mueve a ENERGY a 120 pasos por segundo, sin motor de física y sin Three.js.
- `walkRig.ts` lleva la cámara, las puertas y las piezas que tapan. Al salir devuelve todo. `energyFigure.ts` anima al personaje.
- `features/livingBuilds/usePlay.ts` lleva el juego: conducir, volar o pasear, uno a la vez, y dónde quedó estacionado cada vehículo. El lienzo recibe `playing`.
- El lienzo recuerda la vista y el lugar de cada pieza al empezar a jugar, y los devuelve recién al volver a construir.
- Una pieza con partes que se mueven debe marcarlas para que `pieceMeshPrototype.ts` no las fusione: `isMotionWheel` o `isDoorLeaf`.

### Chispas escondidas (`features/sparks`, interruptor en `sparkProgress.ts`)

- `hidingPlace.ts` explora desde donde empieza ENERGY todo lo que se alcanza caminando, puntúa los lugares y prueba el camino con `stepWalk` antes de aceptar uno. Tarda unos 30 ms.
- `sparkHunt.ts` dibuja la chispa y las luces. `walkRig.ts` lo crea solo si la sesión trae `spark`.
- `sparkCharacter.ts` tiene un dibujo por energía, el mismo en el paseo y en el mapa.
- Lo encontrado se guarda en `localStorage`, en `orbi_blocks_found_sparks`. El formato de las creaciones no cambia.

### Mundos enteros (`features/wholeWorld`, interruptor en `wholeWorld.ts`)

- `wholeWorld.ts` dice qué mundos son enteros y dónde está su centro, que conserva la medida de la mesa antigua. `resolveBuildSurface` devuelve 96x80 para ellos.
- `moveToGround.ts` corre una creación de una medida a otra en casillas enteras. Devuelve `null` si no cabe; nunca recorta.
- `worldFloor.ts` pinta el suelo casilla por casilla. `WholeFloor.ts` lo dibuja con una sola textura y añade botones con volumen solo cerca de la cámara. Una superficie que no se ve recibe los toques.
- `WholeLandscape.ts` pone el cielo, los cerros, el paisaje y el pedestal del héroe. Oculta lo que ocupa una pieza o tapa la vista.
- `heroes.ts` registra los modelos y `WorldHero.ts` los carga al entrar. La política de seguridad permite `connect-src blob:` porque las texturas de un GLB se leen desde la memoria de la página.
- Con el interruptor apagado los mundos vuelven a ser mesas, pero lo ya guardado a 96x80 se vería corrido.

### Héroes vivos (`features/heroes`, `features/heroTalk`)

- `heroPose.ts` tiene los movimientos. Una pose dice hacia dónde apunta cada hueso; `heroBody.ts` la aplica a un modelo con huesos, a ENERGY de bloques o a una chispa.
- `livingHero.ts` decide qué hace: en casa, despegando, en el aire o aterrizando. `heroPlaces.ts` elige dónde ponerse a mirar y guarda un mapa de alturas para no atravesar techos.
- `heroNews.ts` compara las piezas con las que el héroe ya conocía. El lienzo le avisa; el héroe nunca toca la creación.
- `lessons.ts` tiene todos los textos y `heroVoice.ts` los dice. Una grabación solo se usa si su texto en `public/voces/frases.json` es idéntico al que se lee.
- `useWorldTalk.ts` cuida que nunca hablen dos a la vez, sea un héroe o un vecino.

### Vecinos (`features/neighbours`)

- `neighbourhood.ts` es solo cálculo: qué casas hay, por dónde se camina y qué hace cada uno. `NeighbourCrowd.ts` los dibuja y `NeighbourTown.ts` maneja los pedidos.
- `wishes.ts` cuenta lo pedido antes y después: se cumple con la figura lista o con una hecha a mano. No se guarda nada de los vecinos.

### Multiverso y misiones

- `features/multiverse/brickKit.ts` dibuja paisajes con instancias: un paisaje son cientos de bloques en pocas llamadas de dibujo.
- `landmarks.ts` tiene un lugar por energía. Lo usan el mapa (`MultiverseScene.ts`) y el taller (`WorldLandscape.ts`), así que la isla y el mundo siempre coinciden.
- `MULTIVERSE_ENABLED` en `worlds.ts` apaga el mapa, los paisajes y las misiones. La calidad «Bajo» no dibuja el paisaje.
- `features/missions/missions.ts` solo lee las piezas. El dibujo de cada idea es una construcción real que las pruebas arman pieza por pieza.
- Lo logrado se guarda en `localStorage`, en `orbi_blocks_lit_worlds`. El formato de las creaciones no cambia.

### Volar, figuras vivas y noche

- `features/flight/flyerAssembly.ts` reconoce lo que vuela y `spinners.ts` lo que gira. Solo leen las piezas.
- `flightSimulation.ts` es determinista. El mundo es un mapa de alturas de una casilla; `flight.test.ts` lo prueba con órdenes al azar y comprueba que nunca atraviesa nada.
- `livingBuilds/rides.ts` junta lo que rueda y lo que vuela, y calcula lo que ocupa donde está ahora.
- `livingBuilds/figureLife.ts` anima los dibujos de una figura y los deja exactamente donde estaban. `stop()` la interrumpe antes de arrastrar.
- `livingBuilds/nightSky.ts` mezcla las luces de día guardadas en `userData.day` con la noche. Lo que brilla se marca en el prototipo de la pieza, porque las iguales comparten material.

### Casas por dentro y construir paseando (`features/interiors`, `features/walkBuild`)

- `rooms.ts` recorre desde afuera las casillas libres: lo que no alcanza y tiene algo encima es un interior. Devuelve qué piezas forman el techo.
- En el taller, `hiddenIds` aparta esos techos: no se ven, no se tocan y no sirven de apoyo, pero `settle` y las reglas de colocación siguen impidiendo atravesarlos.
- `buildAhead.ts` decide dónde cae lo que ENERGY lleva. `walkRig.ts` lo muestra, lo pide y, con `setBlocks`, suma la pieza nueva al mundo caminable sin releerlo entero.
- `useGroups.put` es la única entrada de lo puesto paseando. `tools.ts` dice qué se puede llevar y `furniture.ts` tiene los muebles.

### La guía (`features/guide`)

- `useGuide.ts` es quien acompaña. Hace una sola cosa a la vez (`Activity`): enseñar un paso, construir juntos, un juego en la mesa, proponer o presentar un color. Mira el taller por `PlayView` y nunca cambia las piezas.
- `skills.ts` tiene los primeros pasos y los consejos: qué se dice, qué se señala, cuándo sirve y cómo se sabe que ya se hizo. Los botones se señalan por su `aria-label` o `data-guide`: si uno cambia de nombre hay que cambiarlo ahí.
- `builds.ts` tiene las construcciones como pasos. `followBuild.ts` busca un lugar libre y compara la mesa con lo que falta: si se mueve lo ya puesto, lo que falta lo sigue, y si se deshace, vuelve atrás.
- `GuideGhost.ts` dibuja el lugar que brilla. En `BuilderCanvas3D` ese lugar atrae a su pieza midiendo en la pantalla, y `guideSpotRef` anota dónde se ve para que `GuideHand.tsx` lo señale. `findFriendlySpot` no ocupa lo que está en `keepFree`.
- `maths.ts` inventa las preguntas de números y `questions.ts` tiene las de energía. `Quiz.tsx` muestra las dos.
- `useNarrator.ts` dice varias frases seguidas. Mientras la guía está activa, `useWorldTalk` calla.
- Las fotos de `public/juntos` se sacan con `takePhoto({ pieces: toBlocks(build) })` y llevan una huella de las piezas: si una construcción cambia, una prueba avisa.
- En este aparato se guarda `orbi_blocks_known_skills` (lo que ya sabe hacer), `orbi_blocks_done_together` y `orbi_blocks_guide`. `GUIDE_ENABLED` en `false` devuelve el juego a como era.

### El aparato (`shared/device`)

- `back.ts`: pila de lo que está abierto. Cada ventana se anota con `useBack`; Atrás cierra la de más arriba.
- `nativeApp.ts`: contrato con la app Android (`window.OrbiApp`, `__orbiBack`, `__orbiSaved`). En el navegador `OrbiApp` no existe.
- `fluidity.ts`: mide cuadros y baja por `PICTURE_STEPS`. `applyPicture`, en `BuilderCanvas3D`, es quien aplica resolución y sombras.
- `restingHand.ts`: distingue un dedo que actúa de una mano apoyada. OrbitControls escucha todo el documento, por eso se filtra su `_onPointerMove`: si una versión nueva de three.js cambia ese nombre, con la palma apoyada la cámara volverá a girar sola.

### Figuras y grupos

- `features/figures/figures.ts` tiene las figuras, escritas con las palabras de `brickwork.ts`. `figures.test.ts` las arma pieza por pieza con las reglas del taller, en las cuatro direcciones.
- `groupPlacement.ts` mueve, gira y apoya un grupo sin deformarlo. `riders.ts` decide qué viaja con él por estar encima.
- `useGroups.ts` guarda la figura que está en la mano y lo elegido. El lienzo solo avisa dónde se tocó.
- Las fotos están en `public/figuras` y su nombre lleva una huella de las piezas. Si una figura cambia, la prueba avisa que falta su foto; `figurePhoto.ts` explica cómo rehacerla.
- `ownFigures.ts` guarda «Mis figuras» en su propia base, `OrbiBlocksKidsFigures`. La de las creaciones no cambia de versión.
- `shared/persistence/backup.ts` escribe y lee la copia de seguridad. Lo que viene de un archivo se copia campo por campo: una creación con algo desconocido no entra.
- `builder/engine/pieceBodies.ts` tiene los cuerpos de rampas, arcos, alas y fuselajes, que llenan su casilla exacta.

## Contratos que no deben romperse

1. **Coordenadas:** `x` columna, `y` fondo, `z` altura. El origen es la esquina de la caja de la pieza.
2. **El dibujo es la verdad.** Una pieza se dibuja en `x + ancho/2, y + fondo/2` con giro de Euler `(rx, -rz, ry)`. La lógica debe coincidir; `drawnMeshOccupancy.test.ts` lo comprueba lanzando rayos contra la malla real.
3. **A 45°** se guarda el origen de la caja sin girar. Cambiarlo rompería creaciones existentes.
4. **Los identificadores de pieza son permanentes.**
5. **`schemaVersion` 3:** las migraciones antiguas solo se aplican a versiones anteriores. Guardar nunca mueve piezas.
6. `getPlacementProfile` devuelve un objeto **compartido**: no se debe modificar.

## Dibujo

- Cada pieza se modela con unas 30 mallas. Se fusionan por material una sola vez por tipo, color y estado.
- Al cambiar algo, solo se rehace la pieza afectada. Las ruedas permanecen separadas para poder girar.
- El volumen de colisión no se dibuja, pero sí recibe toques.
- Los diagnósticos de conectores solo se calculan con las herramientas avanzadas activas.

## Rendimiento medido

Chrome sin ventana, 1280x800, bloques 2x2, Intel UHD, con las compilaciones alternadas. Entre paréntesis, el rango de 3 mediciones de la versión nueva. El original es una medición.

| Piezas | FPS original | FPS nuevo | Pausa al elegir, original | Pausa al elegir, nueva | Llamadas de dibujo |
|---|---|---|---|---|---|
| 50 | 60 | 60 (26 a 60) | 536 ms | 49 ms (35 a 53) | 1.452 → 92 |
| 200 | 36 | 60 | 2.079 ms | 72 ms (70 a 82) | 6.283 → 364 |
| 600 | 12 | 31 a 32 | 7.535 ms | 160 ms (156 a 197) | 19.316 → 1.097 |

Una medición con 50 piezas dio 26 FPS por una pausa aislada que no se repitió.

En la RTX 2060 Max-Q, una medición por versión: con 600 piezas pasa de 14 a 60 FPS y la pausa al elegir, de 4.361 ms a 135 ms. Con 200, de 44 a 60 FPS y de 1.126 ms a 71 ms.

### Conduciendo

Intel UHD, una medición por caso, compilación de producción:

| Escena | FPS |
|---|---|
| Un auto, mesa vacía | 60 |
| 200 piezas a la vista | 38 a 41 |
| 600 piezas a la vista | 33 a 36 |

Reconocer si hay un vehículo tarda 2 ms con 200 piezas y 8 ms con 600, en cada cambio.

### Mundos enteros

Intel UHD, 1280x800, con el equipo enchufado, una medición por caso:

| Escena | Publicada, construir y pasear | Mundo entero, construir y pasear |
|---|---|---|
| GAIA o Block City, 6 piezas | 60 y 60 FPS | 60 y 60 FPS |
| GAIA, 200 piezas | 34 y 30 FPS | 50 y 50 FPS |

**No medido:** tabletas ni móviles reales, consumo de memoria prolongado, mundos grandes con decoración.

## ¿Hace falta otro motor?

**HECHO VERIFICADO:** los límites observados venían de cómo se usaba Three.js, no de Three.js. **Decisión:** se mantiene. Se reconsiderará si, tras usar instancias, 2.000 piezas no llegan a 30 FPS en una tableta de referencia.

## Deuda

| Tema | Detalle | PROPUESTA |
|---|---|---|
| Archivos gigantes | `BuilderCanvas3D` 8.400 líneas, `WorkstationView` 4.400 | Extraer por partes: geometrías, cámara, punteros. Sin reescribir |
| Paquete único | 1,4 MB de JavaScript | Cargar el taller aparte del inicio |
| Conexiones | Se recalculan. `getConnectedGroups` ya agrupa las piezas unidas, primer paso del grafo | `ConstructionGraph`, ver el documento de construcción |
| Piezas inclinadas a 45° | Colisión aproximada en X e Y | Volúmenes convexos por pieza |
