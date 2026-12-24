# Documento de diseño del juego

**Lema:** Construye tu universo. **Promesa:** Diez energías. Infinitas construcciones.

**Origen:** Máximo, de cuatro años, construyendo aviones, trenes y casas con sus maxi bloques.

**Filosofía:** fácil de aprender a los cuatro años, suficientemente profundo para disfrutarlo durante toda la vida.

## El ciclo

| Paso | Hoy (HECHO VERIFICADO) | Meta (PROPUESTA) |
|---|---|---|
| Imagina | 13 mundos y 86 piezas | Bandeja corta de piezas sugeridas |
| Construye | Constructor 3D con encaje y giro de 45° | Tocar, arrastrar y soltar con una mano |
| Dale vida | Botón ¡A rodar! en autos y trenes | Aviones, mecanismos y energías |
| Juega y explora | Conducir por la mesa con cámara de seguimiento | Recorrer mundos amplios |
| Mejora | Guardado y galería | Volver de jugar a construir en un toque |

El juego no tiene cuatro modos. Es un solo constructor que crece.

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

## Energías (PROPUESTA)

Las diez son canon e ilimitadas. Podrían añadir vida opcional al dar ▶: FOTON ilumina, KINETRIX impulsa, AERO sopla, HYDRO ondula, GAIA hace brotar. Elegir color por gusto nunca debe penalizar.

## Lo que no haremos

Vidas, temporizadores, rachas, recompensas por volver, combate obligatorio, monedas ni piezas bloqueadas.
