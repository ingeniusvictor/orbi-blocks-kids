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
