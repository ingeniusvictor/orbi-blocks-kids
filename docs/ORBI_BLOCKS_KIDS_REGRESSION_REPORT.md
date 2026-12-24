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
