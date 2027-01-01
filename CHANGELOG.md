# Cambios

Todo lo de abajo está en la [web pública](https://orbi-blocks-kids.vercel.app) desde el 31-12-2026, salvo la app misma. `main` no lo incluye.

## El dedo manda, versión 5 (0.5)

Nace de probar la app en un aparato de verdad: no dejaba mover los bloques ya puestos ni llevar a ENERGY.

### Corregido
- **Las piezas ya puestas se mueven y se quedan donde se sueltan.** Al levantar el dedo, el juego volvía a guardar el lugar anterior si todavía no alcanzaba a dibujar el nuevo: en un toque rápido la pieza parecía clavada.
- **Un gesto que Android corta sin avisar ya no deja nada pegado.** El primer dedo de un toque nuevo suelta lo anterior, en el taller, en el disco y en los botones de manejar y volar.
- En «Más piezas», con pantalla táctil, la pieza en la mano se lleva con el dedo. Antes giraba la cámara y «Poner aquí» la dejaba en otra parte.
- Al cambiar de nivel o girar la pantalla se sigue mirando lo mismo. Antes la vista saltaba a la ciudad entera y las piezas quedaban diminutas.
- Arrastrar sobre una ventana del juego ya no hace volver a la página anterior ni recargar, y en el teléfono la barra del navegador no tapa los botones de abajo.

### Añadido
- **ENERGY va donde se toca.** También se lo puede llevar con el dedo, y si se lo toca da un salto. El disco sigue igual, y la primera vez ENERGY enseña a usarlo.
- Una pieza se toma aunque el dedo caiga un poco al lado.
- «Este aparato», en la zona de adultos, muestra los toques que el sistema cortó y el último error, para poder ayudar con una foto. No se envía a ninguna parte.

## Lista para Google Play, versión 4 (0.4)

### Añadido
- **Política de privacidad**, en español y en inglés, dentro de la zona de adultos y en `/privacidad.html`.

### Corregido
- En teléfonos chicos la ventana de la guía ya no tapa lo que se construye.

## Guía y aprender, versión 3 (0.3)

### Añadido
- **ENERGY enseña a jugar.** La primera vez, una mano muestra seis cosas de a una: llevar una pieza a la mesa, cambiar de color, poner una encima de otra, mirar alrededor, abrir «Figuras» y llamar al héroe. Avanza cuando el niño lo hace, y se puede cerrar con la X.
- **Consejos a su tiempo.** Pasear, manejar, girar, deshacer, mover, borrar, la noche, abrir las casas y guardar se enseñan cuando sirven y solo si aún no se usaron. El botón **«?»** enseña lo siguiente en cualquier momento.
- **Construir juntos, paso a paso.** Al tocar al héroe se elige entre tres cosas de su energía: 33 en total, como un molino, una represa, un imán o un semáforo. Se ve brillar el lugar de cada pieza, la mano muestra el color y la pieza, se cuenta en voz alta y al final el héroe explica qué tiene que ver con su energía.
- **Contar con bloques:** diez juegos en la mesa (poner tres, una torre de cuatro, una alta y una baja, buscar el triángulo), cuatro cosas para armar que muestran mitades, patrones, tamaños y simetría, y preguntas con dibujos que crecen de a poco hasta diez.
- **33 preguntas de energía**, tres por héroe, que se responden tocando un dibujo.
- **Los colores se presentan.** La primera vez que se elige uno, su héroe dice quién es.
- **Los héroes proponen de verdad:** muestran un dibujo y un botón «¡Vamos!», y si se acepta empiezan juntos. La idea de cada mundo también se puede hacer así.
- **Zona de adultos:** volver a enseñar desde el principio, o que ENERGY solo hable si le preguntan.
- 419 grabaciones nuevas, hechas en el computador como las anteriores.

### Cambiado
- Tocar al héroe abre «¿Qué hacemos juntos?». Su lección está ahí mismo, con su dibujo.

## Casas por dentro, versión 2 (0.2)

### Añadido
- **Ver las casas por dentro.** Un botón aparta los techos, como en una casa de muñecas, y se construye adentro. Funciona con las casas listas y con las hechas a mano.
- **Muebles:** cama, mesa, sillón, cocina, tele, libros, tina y lamparita, y una casa ya amueblada. Al elegir un mueble las casas se abren solas, y al tocarlo responde.
- **Construir paseando.** Con el martillo, ENERGY lleva un bloque o un mueble y lo pone delante de él. Si justo ahí no cabe, encuentra el hueco libre más cercano, nunca detrás de una pared. Se apila hasta donde alcanza, y flotando se llega más arriba.
- **Al entrar a una casa** el techo se aparta y se la ve desde arriba.

### Corregido
- Las fotos de «Mis figuras» salían con todos los pisos aplastados. Las ya guardadas se sacan de nuevo solas.
- Al pasear ya no se esconde lo que está detrás de ENERGY.

## App para tabletas, versión 1 (0.1), en prueba

### Añadido
- **App Android**, hecha como para Google Play: se instala, funciona sin internet, no pide ningún permiso y ocupa toda la pantalla. Se arma con `android/build.sh`.
- **Ícono nuevo:** el nombre como en la portada, en 3D, sobre maxi bloques.
- **Botón Atrás de Android:** cierra lo que esté abierto y después vuelve a la portada.
- **La calidad se ajusta sola.** Si a la tableta le cuesta, el juego baja la nitidez y al final las sombras, y lo recuerda. En la zona de adultos, «Este aparato» permite elegirla y muestra los datos del equipo.
- La portada muestra la versión.

### Cambiado
- En pantallas táctiles crecen los botones de arriba del taller completo y ya no aparece el cuadro «Ejes X/Y/Z».

### Corregido
- **Con la palma apoyada en la pantalla ya se puede construir.** Antes se soltaba la pieza y la cámara giraba sin control. Solo dos dedos que se mueven a la vez mueven la cámara.
- La última pieza se guarda también al salir con el botón de inicio, y nada sigue sonando con el juego escondido.

## Héroes vivos y vecinos, 31-12-2026

### Añadido
- **Los héroes vuelan.** Despegan de su pedestal con fuego en manos y pies, recorren el mundo y miran lo que se construye: señalan, piensan, aplauden. Al pasear, conducir o volar acompañan a ENERGY. Si se los toca, vuelven a su pedestal y enseñan.
- **Los once enseñan su energía**, en cuatro ventanas cortas con dibujos que se mueven. Tres se tocan: el imán se da vuelta, la moneda gira y la luz se apaga. Alrededor del héroe se ve su energía: rayos, agua, imanes, electrones, moléculas.
- **Cada héroe tiene su propia voz**, grabada y distinta. Mientras vuelan comentan poco: saludan, felicitan una figura nueva, cuentan algo de su energía o proponen la idea del mundo. Un adulto puede apagar solo las voces.
- **Vecinos.** Quien construye una casa con puerta ve llegar a alguien a vivir ahí. Pasean, conversan, saludan y se hacen a un lado si viene un auto. Cada tanto uno pide algo con un dibujo. Vale la figura lista o la hecha a mano, y si nadie lo hace no pasa nada.
- **Mis figuras.** «Guardar» lleva lo inventado al estante, con su foto y un nombre, para usarlo en cualquier mundo.
- **Copia de seguridad** en la zona de adultos: todas las creaciones y figuras propias en un archivo. Traerla de vuelta solo agrega; nunca borra ni reemplaza.

### Cambiado
- Los nueve modelos del director tienen ahora huesos. Su aspecto es el mismo, salvo el brazo derecho de KINETRIX: estaba esculpido dentro del casco y se reemplazó por el izquierdo, reflejado.
- La lección de FOTON tiene una ventana más: la luz es lo más rápido que existe.

### Corregido
- Al hablar con el héroe, en un teléfono quedaba fuera de la pantalla y detrás de un edificio no se lo veía. Ahora siempre se le ve la cara.

## La ciudad cobra vida, 31-12-2026

### Añadido
- **Volar.** El avión, el helicóptero y el cohete despegan, también los armados a mano. Pasan solos por encima de los edificios, no se salen del mundo y al pedir bajar buscan un lugar despejado para posarse. No se puede chocar ni perder.
- **El cohete llega al espacio:** el cielo se oscurece y aparecen estrellas, la luna y planetas con los colores de las energías.
- **ENERGY se sube y se baja.** Va de pie sobre lo que conduce o pilota. Al pasear junto a un vehículo aparece «¡Subirse!», y al bajarse lo deja estacionado ahí mientras dure el juego.
- **Humo de colores** al volar.
- **Las figuras responden al tocarlas o cuando ENERGY pasa cerca:** el pato salta, la fuente tira agua, el semáforo cambia, la puerta se abre, el perro ladra. Lo armado a mano también, si tiene ojos, puerta, ruedas o algo que gire.
- **Día y noche** con un botón. De noche alumbran las ventanas y todo lo construido con FOTON, la energía de la luz.

### Corregido
- Al abrir una creación guardada con la cámara movida, los botones quedaban escondidos hasta el primer toque.
- En un teléfono, la idea del mundo quedaba debajo del botón de ENERGY.

## Figuras para armar una ciudad, 30-12-2026

### Añadido
- **27 figuras listas**, con su foto: casa, edificio, tienda, puente, tren, bus, bomberos, avión, cohete, barco, castillo, dinosaurio y más. Todas se pueden armar a mano con las piezas de la bandeja.
- **Se pone cada figura donde se toca**, y se gira antes de ponerla. Si el toque cae sobre algo, busca el lugar libre más cercano.
- **Elegir todo, una pieza o varias.** Lo elegido se arrastra, gira, copia («Otra igual») o borra junto. «Juntar» convierte varias piezas en una figura propia.
- El Pequeño constructor también tiene las figuras, en una ventana con fotos grandes.

### Cambiado
- **Las trece secciones de piezas se ven a la vez.** Antes parecía que solo había dos.
- En teléfonos y tabletas el mundo ocupa la pantalla y los paneles se abren con un botón. En una tableta vertical el mundo medía 160 puntos de ancho; ahora mide 736.
- Las piezas y figuras nuevas aparecen donde se está mirando, no en el centro del mundo.
- Lo que está encima viaja con lo que se mueve, y baja si se borra lo de abajo.

### Corregido
- **El tren y el avión se rehicieron.** Tenían piezas en el aire o sujetas solo de costado.
- El dibujo de algunas piezas dejaba huecos aunque estuvieran bien puestas: chasis, vagón, cúpula, rampas, arcos, fuselaje, alas, tren de aterrizaje y hélice. Ahora llenan su casilla. Las creaciones guardadas no se mueven.

## Llegar volando, 26-12-2026

### Cambiado
- **La primera vez que se llega a un mundo, un vuelo de dron lo muestra entero**, baja rodeándolo, pasa frente a su héroe y termina donde se construye. Dura 5,5 segundos y un toque lo salta.
- Al volver a ese mundo en la misma sesión se ve solo el saludo corto del héroe. Con movimiento reducido no hay vuelo.
- Los botones se esconden mientras se llega.

## FOTON enseña su energía, 26-12-2026

### Añadido
- **Al tocar a FOTON, cuenta la energía de la luz** en tres ventanas con dibujo, voz y una frase corta: qué es, cómo un panel la convierte en electricidad y una casa para construir. También hay un botón con su sol.
- FOTON da dos saltitos y se mece mientras habla. La cámara lo mira y después vuelve a donde estaba.
- Un botón de libro muestra un texto para leer con un adulto.
- **Es un piloto con voz de prueba**, la del aparato. Solo usa voces que funcionan sin internet, y calla si un adulto apagó el sonido.

## FOTON, 26-12-2026

### Añadido
- **FOTON tiene a su héroe verdadero.** Solo falta GAIA, que sigue con su figura de bloques.

## Los héroes ORBI, 26-12-2026

### Añadido
- **Ocho mundos tienen a su héroe verdadero**, con los modelos del director: HYDRO, AERO, TERMO, MAGNE, ATON, KINETRIX, H2NOVA y QUANTUM. FOTON y GAIA siguen con su figura de bloques.
- El héroe se descarga al entrar a su mundo (unos 2,7 MB) y aparece creciendo sobre su pedestal.

### Corregido
- Al salir de un mundo se liberan las texturas de su héroe.

## Empezar en Block City, 26-12-2026

### Cambiado
- **El juego empieza en Block City**, que también es el primero de la lista de mundos.
- **La Mesa ORBI ya no se ofrece.** Con los mundos enteros no hace falta ninguna mesa.
- Los textos hablan del mundo o del suelo, no de la mesa.

### Corregido
- La cara de ENERGY llena su visor. Antes el borde negro se veía roto, sobre todo en el gigante de Block City.

### Creaciones guardadas
- Las hechas en la Mesa ORBI se abren en ella, intactas. Desde ahí se pueden llevar a cualquier mundo; una vez fuera, la mesa deja de aparecer.

## Mundos enteros, 25-12-2026

### Cambiado
- **Cada mundo es un lugar completo, ya no una mesa.** Los diez mundos de energía y Block City miden 96x80 casillas y se puede construir en todas: calles, ríos, lava y rincones. El paisaje se aparta donde se construye.
- **La Mesa ORBI es la primera y donde se empieza.** La «Mesa» sola ya no se ofrece.
- Al cambiar de mundo, la creación viaja entera al centro del nuevo. Si no cabe, se queda en su mundo y el juego lo explica.

### Añadido
- **Un héroe gigante por mundo**, que recibe al llegar. Es una figura de bloques hasta integrar los modelos del director. Ver [Héroes](docs/HEROES.md).

### Creaciones guardadas
- Se abren en el centro del mundo, con cada pieza en el mismo lugar respecto a las demás. Al guardarse quedan con la medida nueva: una versión anterior del juego las mostraría corridas.
- Las hechas en la «Mesa» se siguen abriendo en ella.

## Árboles derechos, 25-12-2026

### Corregido
- **La copa del árbol se centra en su tronco.** Quedaba corrida media casilla, porque mide 2x2 y la columna 1x1. Vale al tocar, al arrastrar y con las flechas.
- Sobre la mesa, una base ancha o dos columnas, la copa sigue en la cuadrícula. También si al centrarse chocara con otra pieza o saliera de la mesa.
- Los árboles ya guardados se abren donde estaban. Se centran al volver a poner la copa.

## Chispas escondidas, 25-12-2026

### Añadido
- **Diez chispas, una por energía.** En cada mundo del multiverso, la suya se esconde durante el paseo: detrás, dentro o encima de lo que se construyó.
- **Una pista cuando se quiera:** al tocar el botón de arriba salen tres luces que muestran por dónde caminar. También aparecen solas si se camina un buen rato sin encontrarla.
- Al encontrarla se celebra, acompaña a ENERGY y queda jugando sobre su isla en el mapa.
- Cada paseo la esconde en otro sitio. Sin reloj, puntos ni contador, y ningún mundo depende de encontrarla.

## Cabina y puerta, 25-12-2026

### Corregido
- **La cabina se ve como una cabina:** cuerpo de 2x2, dos pisos, ventanas a los cuatro lados y techo con conectores. Antes se dibujaba como una puerta delgada. También cambia su dibujo en la bandeja.
- **La «Puerta Arquitectónica 2x1x3» se apoya en la mesa** y ocupa sus tres pisos. Antes estaba registrada con uno y se dibujaba hundida.

### Creaciones guardadas
- Ninguna pieza se mueve ni se pierde. Una puerta antigua crece en su sitio si tiene espacio libre. Si ya había algo encima, conserva su medida anterior y la creación se ve como antes.

## Pasear con ENERGY, 25-12-2026

### Añadido
- **ENERGY camina por lo que se construyó.** Se entra con el botón de su cara, en los dos niveles, cuando hay al menos una pieza.
- Sube solo los bloques de un piso, las escaleras y las rampas. Un botón salta y, si se mantiene, flota hasta cualquier altura construida.
- Pasa bajo puentes y portales. El marco de puerta se abre cuando se acerca.
- Un disco para caminar y un botón para saltar, o teclado. Arrastrar en otra parte gira la cámara.
- Lo que tapa a ENERGY se aparta mientras tapa, como en una casa de muñecas.
- No se cae de la mesa ni puede perder. La creación no cambia.

## Multiverso, 25-12-2026

### Añadido
- **Multiverso ORBI:** ENERGY en el centro y once islas de maxi bloques, una por energía más Block City. Se gira con el dedo o las flechas y se viaja con un botón. Todos los mundos están abiertos desde el principio.
- **Paisaje alrededor de la mesa** en todos los mundos: cielo, suelo y un lugar propio (volcán, represa, molinos, arcoíris…). Se aparta solo cuando quedaría entre la cámara y la mesa.
- **Una idea para construir en cada mundo**, con dibujo y un punto por paso. Sin reloj, fallos ni premios que cobrar. Al lograrla se enciende el núcleo de ese mundo en el mapa.
- Portada nueva, icono del juego y archivos para publicar una versión web en Vercel.

### Cambiado
- Los mundos y las piezas reciben la luz completa. Antes se veían apagados y el amarillo FOTON salía ocre.
- En Pequeño constructor, la cámara mira un poco más al frente para que se vea el mundo.

### Corregido
- En Pequeño constructor, tocar una pieza pone la nueva justo encima. Antes, cada toque la corría una casilla hacia la cámara y una torre terminaba en escalera. En el borde todavía se puede correr a propósito.

## Tacto y sonido, 24-12-2026

### Añadido
- Al poner una pieza, cae, toca y se asienta en menos de 0,3 s. Los conjuntos se arman piso por piso. Con «reducir movimiento» aparece en su sitio y solo suena.
- Nuevo sonido de encaje, en dos partes: el clic de los botones y el cuerpo de la pieza. Las grandes suenan más graves, las torres suben de nota y nunca se repite el mismo tono dos veces seguidas.
- Reflejos de plástico en las piezas, sin cambiar el color de ninguna energía.

### Corregido
- La sombra cubre la mesa entera. Antes solo cubría el centro y las piezas de los bordes parecían flotar.
- Tocar una pieza sin moverla ya no suena como si encajara.

### Rendimiento
- La sombra se recalcula solo cuando algo se mueve. Con 600 piezas en la gráfica Intel: mesa clásica de 33 a 39 FPS; ciudad y pequeño constructor, iguales.

## Cierre de seguridad, 24-12-2026

### Corregido
- «Guardado» solo aparece cuando la creación quedó de verdad en el dispositivo. Si no, sale **No se guardó**, con la explicación y un botón para reintentar.
- Cerrar la pestaña con algo sin guardar pide confirmación.
- Si no se pueden leer o borrar creaciones, el juego lo dice.

### Seguridad
- Cero avisos en `npm audit` (había 25). Vite pasa a 6.4.6, sin cambio de versión mayor.
- Las fuentes vienen con el juego: ya no se pide nada a Google.
- La versión compilada bloquea cualquier conexión externa.
- `npm run dev` solo responde a este equipo. Para jugar en una tableta está `npm run tableta`.
- Se retiraron `@google/genai`, `express` y `dotenv`, que no se usaban.

## Pequeño constructor, 24-12-2026

### Añadido
- Nivel **Pequeño constructor**: ocho piezas, diez colores y botones grandes, sin ejes ni texto obligatorio.
- Se toca una pieza y luego la mesa, o se arrastra desde la bandeja. Si el dedo no acierta, la pieza va al lugar válido más cercano.
- Cámara cercana que encuadra todo lo construido.
- **Más piezas** abre el taller completo y **Pequeño constructor** vuelve, con la misma creación. También se elige en la zona de adultos.

### Cambiado
- Quien nunca eligió nivel empieza en Pequeño constructor. El taller completo no perdió nada.

### Corregido
- Girar el tren o el avión de ejemplo ya no lo desarma: antes las piezas giraban 45° y sus posiciones 90°. Ahora todo gira 90°.
- Arrastrar una pieza es un solo paso de deshacer, no uno por casilla.
- Los dibujos de las piezas largas ya no salen cortados, y los chasis muestran sus ruedas.

## Construcciones vivas, 24-12-2026

### Añadido
- Botón **¡A rodar!** cuando la construcción tiene un chasis, o tres o más ruedas sueltas en dos ejes.
- Conducir con botones grandes, varios dedos a la vez, flechas o WASD. Bocina, motor suave y cámara que sigue al vehículo.
- Los vagones enganchados siguen a la locomotora.
- Al volver a construir, todo queda donde estaba: conducir nunca modifica la creación.

### Corregido
- En el tren de ejemplo, la cabina se apoyaba también en el primer vagón. Los vagones están ahora una casilla más atrás.

## RECOVERY-01, 24-12-2026

### Corregido
- Guardar una creación ya no mueve sus piezas y salir enseguida ya no pierde el último cambio.
- El juego abre aunque el navegador bloquee el almacenamiento.
- Lo que choca, apoya y encaja coincide con lo que se ve, también a 45°.
- Los bloques girados aceptan piezas encima, y las flechas mueven una casilla.
- Las piezas inclinadas ya no atraviesan la mesa.
- Se puede entrar a la zona de adultos: un dibujo tapaba el candado.
- La mesa se ve en pantallas verticales.
- Cada mundo muestra sus colores, cielo y luz al abrir una creación, sin niebla que la esconda.
- QUANTUM y GAIA ya no quedan tapados en el selector.

### Mejorado
- Construir es mucho más fluido: con 600 piezas, elegir una pasa de 7,5 s a 0,16 s de pausa en Intel UHD.
- Miniaturas de la galería encuadradas en la creación.
- Música y efectos se apagan por separado.
- `npm ci` funciona en un clon limpio (se retiró `eslint-plugin-react`, sin uso).
- `iniciar-juego.bat` funciona desde cualquier carpeta.

### Añadido
- Interruptor «Herramientas avanzadas» en la zona de adultos.
- 50 pruebas nuevas y la documentación de `docs/`.
