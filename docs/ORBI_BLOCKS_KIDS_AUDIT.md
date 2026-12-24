# Auditoría RECOVERY-01

Fecha: 24-12-2026. Punto de partida: `main` en `6a38e81`. Rama de trabajo: `recovery/recovery-01-baseline`.

**Cómo leer estos documentos.** Cada afirmación lleva una de cuatro etiquetas:

| Etiqueta | Significado |
|---|---|
| **HECHO VERIFICADO** | Reproducido o medido sobre el código o el juego |
| **HIPÓTESIS** | Explicación probable, sin demostrar |
| **PROPUESTA** | Trabajo sugerido, no implementado |
| **VALIDADO** | Implementado y comprobado con pruebas o jugando |

## 1. Línea base reproducible

**HECHO VERIFICADO**, en Node 26.13 y Windows 11:

| Comprobación | Resultado en `6a38e81` |
|---|---|
| Pruebas | 497 en total: 468 pasan y 29 fallan, en 3 archivos |
| TypeScript | Pasa |
| ESLint | 0 errores, 4 advertencias |
| Compilación | Pasa; 2.113 módulos, 1.401 kB (366,5 kB gzip) |
| `npm ci` | **Falla** en un clon limpio, por `eslint-plugin-react` |

**VALIDADO:** ese complemento no lo usaba ninguna configuración; al retirarlo, `npm ci` funciona en un clon limpio.

Para reproducir la línea base original: `npm ci --legacy-peer-deps` y luego `npm run test:run`, `typecheck`, `lint` y `build`.

### Causa de los 29 fallos

**HECHO VERIFICADO.** Desde Node 25 existe un `localStorage` global propio, sin definir, que tapa al de jsdom. Con `NODE_OPTIONS=--no-experimental-webstorage` los tres archivos pasan 30 de 30. No era solo un problema del entorno: la app leía el almacenamiento sin protección y un navegador que lo bloquee la habría dejado sin abrir. **VALIDADO:** el acceso ahora pasa por `safeStorage.ts`, que nunca lanza errores.

## 2. Defectos encontrados y corregidos

Todos son **HECHO VERIFICADO** en el original y **VALIDADO** tras la corrección.

| Defecto | Efecto para quien juega | Cómo se comprobó |
|---|---|---|
| Guardar movía las piezas | Un árbol en (2,5, 2,5) reaparecía en (23, 17) | Pruebas y juego |
| Zona de adultos inaccesible | El anillo de progreso tapaba el candado y absorbía los clics | Pulsación real con ratón |
| Mesa invisible en vertical | En un móvil de 390x844 no se veía la mesa | Capturas |
| Mundos sin su aspecto al abrirlos | Una creación guardada en QUANTUM se veía como la mesa común | 18 capturas |
| Botones de mesa casi negros | El color de zona se multiplicaba por otro oscuro | 18 capturas |
| Niebla que escondía la mesa | HYDRO, TERMO, ATON y QUANTUM quedaban casi invisibles | 18 capturas |
| Pausas al construir | 7,5 s por movimiento con 600 piezas | Medición en Chrome |
| Colisiones falsas a 45° | 70,4 % de choques reales sin detectar | 20.000 pares al azar |
| Bloques girados que no apilaban | Un 1x1 no encajaba sobre barras a 90° o 270° | Pruebas y juego |
| Flechas que teletransportaban | Un paso podía mover la pieza hasta 7 casillas | Prueba |
| Piezas bajo la mesa al inclinar | 2.144 de 3.072 orientaciones | Prueba exhaustiva |
| Conectores fuera de 24x16 | Un árbol no podía plantarse en (28, 20) | Prueba |
| Etiqueta «MESA 32x24» | Tapaba los botones QUANTUM y GAIA | Capturas |
| Miniaturas vacías en la galería | La ventana era fija de 16x12 | Prueba y juego |
| Música atada a los efectos | No se podían apagar por separado | Prueba |
| Último cambio perdido al salir | Si se salía antes de 1 segundo | Prueba y juego |

Evidencia: [mundos antes](evidencia/mundos-antes.jpg), [mundos después](evidencia/mundos-despues.jpg), [móvil antes y después](evidencia/movil-antes-despues.jpg), [tren y avión](evidencia/tren-y-avion.jpg), [zona de adultos](evidencia/zona-adultos.jpg).

## 3. Inventario

**HECHO VERIFICADO:**

- **86 piezas** con identificadores únicos: básicas 14, tubulares 14, vehículos 12, formas 10, aviación 10, especiales 8, redondeadas 7, mecanismos 5, hábitat 3, naturaleza 2, criaturas 1.
- **18 escenarios**: 13 visibles en el selector y 5 antiguos de 12x12 que solo se abren desde creaciones guardadas.
- **Iniciales**: tren y avión, 13 piezas cada uno, sin piezas sueltas y con 1 solapamiento cada uno.
- **Aprende**: 10 números y 27 letras. **9 números y 16 letras tienen piezas guía solapadas**, así que no pueden construirse tal como se muestran.

## 4. Qué se jugó

| Área | Estado |
|---|---|
| Colocar, apilar, girar a 45°, arrastrar, deshacer | VALIDADO en el juego |
| 18 mundos, abiertos desde una creación guardada | VALIDADO con capturas |
| Tren y avión de ejemplo | VALIDADO: se colocan y guardan 13 de 13 piezas |
| Galería y reapertura | VALIDADO |
| Candado y ajustes de adultos | VALIDADO |
| Pantalla de móvil | Se ve y permite colocar. **Sin probar en un dispositivo táctil real** |
| Sonido escuchado por una persona | **Sin verificar** |
| Uso por un niño de 4 años | **Sin verificar** |

## 5. Pendiente

| Prioridad | Hallazgo (HECHO VERIFICADO) |
|---|---|
| Alta | `npm audit`: 25 avisos (3 críticos, 8 altos). Uno afecta al servidor de desarrollo de Vite, que hoy se expone a toda la red con `--host=0.0.0.0`. **Resuelto** en el cierre de seguridad |
| Alta | `.antigravity/` publica 95 MB de registros de sesión. No hallé claves ni correos con búsqueda por patrones, pero sí 2.871 rutas de archivos locales |
| Alta | Las fuentes se piden a Google, mientras la zona de adultos afirma «Sin internet». **Resuelto** |
| Media | Si IndexedDB falla, la creación queda solo en memoria y la pantalla dice «Guardado». **Resuelto** |
| Media | No hay archivo LICENSE, aunque 64 archivos declaran Apache-2.0 |
| Media | En móvil, al elegir pieza el panel de controles tapa la mesa. Resuelto en Pequeño constructor; sigue en el taller completo |
| Media | Las guías de números y letras solapadas; el progreso cuenta cada bloque como 1x1 |
| Baja | `@google/genai`, `express` y `dotenv` no se usan en `src`. **Retirados** |
| Baja | En `ruta-kinetrix` el camino sobresale de la mesa y parte de ella no tiene botones |

El stash histórico y el bundle de respaldo **no se han auditado**: no están en GitHub ni en este equipo.
