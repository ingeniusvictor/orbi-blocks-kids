# Registro de decisiones

| N.º | Decisión | Motivo | Se revisa si |
|---|---|---|---|
| 1 | Seguir con Three.js | Los límites medidos venían del uso, no de la librería | 2.000 piezas no llegan a 30 FPS con instancias |
| 2 | El dibujo manda sobre la lógica | El niño confía en lo que ve | Nunca |
| 3 | Conservar el origen sin girar a 45° | Cambiarlo rompería creaciones guardadas | Existe una migración probada |
| 4 | `schemaVersion` 3; migraciones solo hacia atrás | Guardar movía piezas | Cambia el formato |
| 5 | Un conector gana a la mesa solo a menos de 1 unidad | Evita que la pieza salte lejos del dedo | Pruebas con niños |
| 6 | Fusionar mallas por tipo antes que usar instancias | Mucho beneficio con poco riesgo; conserva partes móviles | Se necesiten más de 600 piezas fluidas |
| 7 | Luz del mundo al 25 % de tinte y niebla máxima del 12 % | El color de la pieza es su energía | El director creativo pide otro aspecto |
| 8 | Herramientas técnicas tras un interruptor de adultos | Distraían y tapaban la mesa; siguen disponibles | No aplica |
| 9 | Piloto del automóvil antes del pulido gráfico | Falta que ocurra algo al terminar | El director prefiere otro orden |
| 10 | Corregir el caso 13 del catálogo educativo | Contradecía el dibujo, demostrado con rayos | No aplica |
| 11 | Conducir mueve los dibujos, nunca los datos | La creación no puede dañarse jugando | No aplica |
| 12 | Conducción determinista, sin motor de física | Siempre responde, no vuelca y se puede probar | Se necesiten rampas o choques entre vehículos |
| 13 | Vagones que siguen al enganche | El tren de ejemplo muestra el botón y debía rodar entero | No aplica |
| 14 | Sin elección previa, el taller abre en Pequeño constructor | El juego nació para un niño de cuatro años; el completo está a un toque | Las familias prefieren empezar por el completo |
| 15 | Los niveles ocultan, no bloquean | Nadie queda limitado por su edad, y la creación es siempre la misma | No aplica |
| 16 | Un toque impreciso se corrige hasta 3 casillas | Rechazar sin explicar frustra a quien no lee | Pruebas con niños |
| 17 | En Pequeño constructor no están los mundos ni «¡Terminé!» | Bandeja corta y mesa despejada; ambos siguen en el taller completo | Máximo los pide |
| 18 | Vite 6.4.6 y no la 8 | Cierra los avisos sin arriesgar un salto mayor | Vite 6 deja de recibir parches |
| 19 | Bloquear conexiones externas al compilar, no solo evitarlas | Una dependencia futura tampoco podrá conectarse | Se necesite un servicio propio aprobado |
| 20 | El aviso de guardado no interrumpe el juego | Es para el adulto; el niño puede seguir construyendo | No aplica |
| 21 | Retirar `@google/genai`, `express` y `dotenv` | Sin uso en el código y con avisos de seguridad | Se apruebe una función que los necesite |
| 22 | La caída mueve solo el dibujo, no los datos | Guardar, deshacer o conducir a mitad de la caída no puede dejar una pieza mal puesta | No aplica |
| 23 | El reflejo solo brilla y su luz acompaña a la cámara | Si iluminara o estuviera fija, las tapas se verían casi blancas y se perdería el color de la energía | Se cambie el motor de materiales |
| 24 | Los mundos y la mesa no reciben reflejos | Las piezas son lo que debe destacar, y así cuesta menos | Se rehaga el arte de los mundos |
| 25 | El multiverso es un mapa para elegir mundo, no otro juego | Une ORBI Blocks Kids con el resto del universo ORBI y mantiene un solo constructor | Se apruebe un modo aparte |
| 26 | Todos los mundos abiertos desde el primer día | Ninguna energía es escasa y nada se bloquea | Nunca |
| 27 | Misiones reconocidas por las piezas, sin reloj ni puntos | El director pidió modalidades entretenidas; así son invitaciones y no exigencias | Pruebas con niños |
| 28 | ENERGY es el protagonista dorado y FOTON una energía aparte | Es el canon escrito en ORBI Energy Swarm | El director lo cambia |
| 29 | El paisaje no toca la mesa, no recibe toques ni da sombra | Construir va primero, y así no cuesta fluidez | No aplica |
| 30 | Multiplicar la luz de los mundos por unas dos veces | Se diseñaron con la escala antigua de three.js y se veían a menos de la mitad de su brillo | Se rehaga la iluminación |
| 31 | Tocar una pieza la usa de base; el borde permite correrla | Cada toque desviaba la torre una casilla | Pruebas con niños |
| 32 | ENERGY pisa el dibujo de las piezas, no sus casillas | Así una rampa se sube y una puerta se cruza, como el niño espera al verlas | No aplica |
| 33 | Un piso se sube solo; mantener el salto hace flotar | Con cuatro años, saltar justo a tiempo frustra; flotando se llega a todo lo construido | Pruebas con niños |
| 34 | ENERGY no puede caerse de la mesa ni perder | Es un paseo, no una prueba de habilidad | Nunca |
| 35 | Apartar las piezas que lo tapan en vez de meter la cámara en la casa | Dentro de un cuarto pequeño la cámara quedaba dentro de las paredes | Pruebas con niños |
| 36 | ENERGY lleva una sombra propia y simple | Rehacer la sombra de toda la creación en cada cuadro es lo más caro de dibujar | Mejore el sistema de sombras |
| 37 | La puerta antigua con algo encima conserva su medida (`HABITAT-01-H1`, fuera de la bandeja) | Subir lo apoyado podía chocar con otras piezas; nada de lo guardado debe moverse | No aplica |
| 38 | La cabina es igual por los cuatro lados | El niño no tiene que saber cuál es el frente para que su auto se vea bien | Pruebas con niños |
| 39 | La chispa se esconde entre lo construido, no en el decorado | Así cada creación del niño es el juego, y construir más da mejores escondites | Pruebas con niños |
| 40 | Antes de esconderla, el juego recorre el camino con el movimiento real de ENERGY | Calcular los pasos fallaba en el 8 % de las creaciones caóticas; una chispa inalcanzable sería injusta | No aplica |
| 41 | Sin contador ni «faltan 3»; cada paseo la vuelve a esconder | Ninguna energía es escasa y nada debe empujar a completar | Nunca |
| 42 | La mesa de siempre y Block City no tienen chispa | Cada energía vive en su mundo | El director lo cambia |
| 43 | La copa del árbol se corre media casilla cuando se apoya en un solo tronco de 1x1 | En la cuadrícula sus centros nunca coinciden y el árbol se ve torcido. Las demás piezas no cambian | Se añade otra pieza que deba centrarse |
| 44 | Cada mundo se construye de punta a punta, en 96x80 casillas | El director pidió que el mundo entero sea la mesa. Es diez veces la superficie de la mesa normal y cinco la de Block City, y sigue fluido | Mundos por trozos, más grandes |
| 45 | La Mesa ORBI va primero y la «Mesa» sola se retira de la lista, sin borrarla. **Sustituida en parte por la 50** | Eran casi iguales, y hay creaciones guardadas en ella | No quede ninguna |
| 46 | Las creaciones guardadas se corren al centro del mundo, sin recortar nunca | Así se ven donde estaban. El cambio es exacto y se puede deshacer | No aplica |
| 47 | El paisaje se aparta donde se construye | Construir va primero; así ninguna casilla está bloqueada | No aplica |
| 48 | Al llegar se ve primero al héroe y luego la cámara baja a construir. Un toque la adelanta | Presenta el mundo sin obligar a esperar. No ocurre con movimiento reducido | Pruebas con niños |
| 49 | Los héroes son figuras de bloques hasta tener los modelos del director | El mundo no queda vacío y nadie inventa el diseño de sus personajes | Lleguen los GLB |
| 50 | Se empieza en Block City y la Mesa ORBI también se retira, sin borrarla | El director vio que con los mundos enteros sobra. Lo guardado en ella se abre igual | El director lo cambia |
| 51 | Los héroes brillan un poco con sus propios colores, en vez de añadir reflejos a los mundos | Son de metal y se veían casi negros; así destacan ojos y núcleos sin coste extra | Los mundos tengan reflejos |
| 52 | Los héroes enseñan solo si el niño los toca: tres ventanas, sin preguntas ni premio | Aprender es una invitación, como las ideas de cada mundo | Pruebas con niños |
| 53 | Con una pieza en la mano, tocar al héroe construye y no abre la ventana | Construir va primero | No aplica |
| 54 | La voz de prueba es la del aparato y solo si funciona sin internet | Nada de lo que se dice sale del aparato. Suena distinto en cada uno | Se graben las voces |
| 55 | El vuelo de llegada se ve una vez por mundo y sesión; después, el saludo corto | El director pidió mostrar lo grande que es cada mundo. Repetirlo siempre haría esperar | Pruebas con niños |
| 56 | Toda figura lista se arma pieza por pieza con las reglas del taller, y una prueba lo comprueba | El director pidió figuras «con base real»: el niño puede desarmarlas y volver a hacerlas | Nunca |
| 57 | El tren y el avión nuevos no reemplazan a los ya guardados | Nada de lo guardado debe moverse | No aplica |
| 58 | Una figura se pone al tocar; una pieza suelta se acomoda y se confirma | La figura es grande y se ve bien dónde cae; la pieza pide más precisión | Pruebas con niños |
| 59 | Al tocar una figura se elige entera; de ahí se pasa a una pieza o a varias | Mover la casa completa es lo más pedido, y desarmarla sigue a un toque | Pruebas con niños |
| 60 | Las fotos de las figuras son archivos y no dibujos 3D en vivo | Veintisiete dibujos 3D al abrir el estante frenarían una tableta; las fotos pesan 132 KB en total | No aplica |
| 61 | Los paneles laterales quedan guardados en pantallas de menos de 1.024 puntos, y el de edición hasta 1.280 | En una tableta tapaban casi todo el mundo | Pruebas con niños |
| 62 | La nave esquiva sola, no se sale del mundo y aterriza en lo despejado | Con cuatro años, chocar o caerse frustra; volar debe salir bien siempre | Pruebas con niños |
| 63 | Lo que vuela se reconoce por sus piezas, no por ser una figura lista | Así también despega lo que el niño inventa | Pruebas con niños |
| 64 | Lo estacionado queda donde se dejó solo mientras dura el juego | Al volver a construir, cada pieza está en su lugar: jugar nunca cambia la creación | Los niños piden que se quede |
| 65 | De noche alumbra FOTON y no una pieza especial | Enseña qué es cada energía con lo que ya está construido | Las demás energías tengan su efecto |
| 66 | De noche hay tres luces de verdad, junto a lo que se mira; el resto solo brilla | Iluminar con todas frenaría una tableta | Mundos con otra iluminación |
| 67 | Las voces de las figuras son tonos cortos hechos por el juego | No hay grabaciones que licenciar y todas suenan parejas | Se graben sonidos |
| 68 | Un solo juego de movimientos para todos los héroes, escrito como direcciones y no como giros | Se escribe una vez y sirve para cada modelo, aunque se haya esculpido en otra postura | Un héroe necesite uno propio |
| 69 | En su pedestal el héroe es gigante y volando es chico | Así acompaña sin tapar lo que se construye. Se pone siempre al fondo y a un lado | Pruebas con niños |
| 70 | El héroe comenta poco: como mucho una frase por minuto, y nunca con la lección abierta | Construir va primero. Un personaje que habla todo el tiempo cansa | Pruebas con niños |
| 71 | Las voces se graban una vez con un modelo abierto y viajan con el juego. **Reemplaza a la 54** | Suenan igual en todos los aparatos y nada sale a internet. La voz del aparato queda de respaldo | El director grabe voces humanas |
| 72 | El brazo derecho de KINETRIX es el izquierdo reflejado | Se esculpió metido en el casco y al moverlo se estiraba | Llegue un modelo con los brazos separados |
| 73 | GAIA sigue siendo una chispa de bloques, que ahora también vuela y enseña | Nadie inventa el diseño de los personajes del director | Llegue su modelo |
| 74 | Los vecinos viven solo donde hay una casa con puerta, ocho como máximo | Es la recompensa natural de construir una casa. Más gente frenaría una tableta | Pruebas en tabletas reales |
| 75 | Un pedido no tiene reloj, premio ni castigo; se va solo si nadie lo hace | Es una idea, no una tarea | Nunca |
| 76 | «Mis figuras» se guarda en una base aparte de las creaciones | Cambiar la base de las creaciones impediría volver a una versión anterior del juego | No aplica |
| 77 | El juego pone el nombre de lo guardado: «Mi auto», «Mi casa 2» | A los cuatro años nadie escribe | Los niños mayores lo piden |
| 78 | Traer una copia solo agrega, y revisa cada campo del archivo | Nadie debe perder una creación por tocar un botón, y un archivo de fuera no es de fiar | No aplica |
| 79 | La app Android es el mismo juego web dentro de un WebView, sin Gradle, como ORBI DASH | Un solo juego que mantener, y el método ya está probado en Google Play | Haga falta algo que el WebView no da |
| 80 | Paquete `com.orbiecosystem.blockskids` y llave de firma propia, fuera del repositorio | Google Play no deja cambiarlos después de publicar. Si se pierde una llave, no arrastra a los otros juegos | Nunca |
| 81 | La app no pide ningún permiso, ni siquiera internet | Es para niños: que no se conecte se puede comprobar en la ficha de la app | Una función acordada lo necesite |
| 82 | Una mano quieta no cuenta como segundo dedo | Los niños apoyan la palma al construir | Pruebas en tabletas reales |
| 83 | Se baja la imagen solo si el juego va lento, por pasos, y se vuelve atrás si no ayudó | Una tableta sencilla necesita fluidez; una buena no debe verse peor | Pruebas en tabletas reales |
| 84 | Sin toques durante cuatro minutos, la pantalla se apaga como siempre | Alcanza para escuchar una lección y no gasta la batería de una tableta olvidada | Pruebas con niños |
| 85 | Una casa es cualquier espacio cerrado por paredes y con techo, no una figura especial | Lo hecho a mano vale lo mismo que lo listo | No aplica |
| 86 | Abrir una casa aparta el techo solo de la vista | La creación no cambia: lo apartado sigue ahí y no se puede atravesar | Nunca |
| 87 | Paseando se puede poner y deshacer, pero no borrar lo que ya estaba | Un niño no debe romper su ciudad por apretar un botón | Los niños mayores piden romper |
| 88 | Un mueble busca solo dónde cabe | A los cuatro años no se calculan casillas | Pruebas con niños |
| 89 | Se enseña mostrando con una mano sobre los botones de verdad, y se avanza al hacerlo | Máximo puso piezas sin parar porque nada le decía para qué servía cada cosa. Una lámina con texto no le sirve a quien no lee | Pruebas con niños |
| 90 | La guía nunca bloquea: todo lo demás se puede tocar, y cerrarla o ignorarla está bien | Guiar sin frenar la creatividad | Nunca |
| 91 | Al construir juntos importan la pieza y el lugar; el color es una sugerencia | El niño decide cómo se ve lo suyo | No aplica |
| 92 | Si el niño tapa el lugar que falta, se termina la guía con «tu idea también me gusta» | Su idea va primero | Pruebas con niños |
| 93 | Con guía, tocar un color no repinta lo que ya se puso | El color es para la pieza que viene; si no, el tronco terminaba verde | No aplica |
| 94 | Mientras construye no se le habla: consejos y propuestas esperan a que descanse, y tras tres sin respuesta callan | Un juego que habla sin parar cansa, y más con la tableta sola en la mesa | Pruebas con niños |
| 95 | ENERGY enseña y cuenta en todos los mundos; el héroe propone y habla de lo suyo | Una sola voz conocida para aprender a jugar, y cada energía con su personaje | Pruebas con niños |
| 96 | Equivocarse en una pregunta solo aparta ese dibujo. No hay puntos, y las cantidades crecen al acertar | Es para descubrir, no un examen | Nunca |
| 97 | Las torres que se comparan se dibujan todas a la misma escala | Si no, la de dos pisos se veía tan alta como la de cinco y enseñaba mal | No aplica |
| 98 | Lo que se arrastra lo recuerda el lienzo, no React, y el primer dedo de un toque nuevo suelta lo anterior | En un aparato real los avisos llegan pegados o no llegan: la pieza volvía a su lugar o quedaba trabada | No aplica |
| 99 | ENERGY va donde se lo toca o se lo lleva con el dedo; el disco es una forma más | Un niño intenta mover lo que ve, no un mando | Pruebas con niños |
