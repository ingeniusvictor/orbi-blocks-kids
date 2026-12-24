# Sistema de construcción

## Estado actual

**HECHO VERIFICADO**

- Una pieza ocupa celdas, se apoya en su base y ofrece botones arriba. Una pieza nueva es válida si está dentro de la mesa, no choca y está apoyada o conectada.
- Las piezas de cuadrícula se mueven de casilla en casilla. Árboles, ruedas y hélices se ajustan al conector compatible más cercano y pueden quedar en posiciones fraccionarias.
- El giro avanza de 45° en 45°. Al girar una pieza colocada se elige el siguiente paso que cabe; si ninguno cabe, el juego lo explica.

**VALIDADO en RECOVERY-01**

| Regla | Prueba |
|---|---|
| Lo que choca en la lógica es lo que se ve | 384 orientaciones sin diferencias; malla real en 28 de 28 casos |
| A 45° se compara la huella real | 20.000 pares sin diferencias |
| Ninguna pieza atraviesa la mesa al girar | 3.072 orientaciones |
| Una pieza a 45° sobre otra pivota en un botón | Prueba y juego |
| Un conector ajeno gana a la mesa solo a menos de 1 unidad | Pruebas |
| El encaje rápido da el mismo resultado que el anterior | 400 escenas al azar |

## Límites conocidos

**HECHO VERIFICADO**

- Las inclinaciones de 45° en X o Y usan una colisión aproximada.
- Girar una pieza base no arrastra las que tiene encima.
- Arrastrar una pieza que pivotó a 45° vuelve a redondear su posición.
- El avión de ejemplo contiene un solapamiento. El del tren se corrigió: unía la locomotora con el primer vagón.

## PROPUESTA: ConstructionGraph

Un grafo derivado de las piezas, sin cambiar el formato guardado:

- **Nodo:** una pieza. **Arista:** un par de conectores, con tipo `fija`, `eje` o `bisagra`.
- **Grupo rígido:** piezas unidas solo por aristas fijas. Es la unidad que se mueve y gira junta.
- **Usos:** mover una torre completa, saber qué cae al quitar una pieza y reconocer un vehículo (un grupo rígido más cuatro ruedas en ejes).

Criterios de aceptación: construir el grafo de 600 piezas en menos de 16 ms, mover un grupo sin perder conexiones y abrir sin cambios toda creación existente.

## PROPUESTA: catálogo paramétrico

Cada pieza sería una familia más parámetros (`ladrillo 2x4 alto 1`). La geometría, los conectores, la colisión y la miniatura saldrían de esa única definición. Hoy la miniatura del catálogo es un dibujo aparte y puede diferir de la pieza real.
