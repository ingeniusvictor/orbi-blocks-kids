# Seguridad infantil

## Requisitos no negociables

| Requisito | Estado |
|---|---|
| Sin publicidad, compras ni cajas sorpresa | HECHO VERIFICADO: no existen en el código |
| Sin chat, perfiles públicos ni cuentas | HECHO VERIFICADO |
| Sin rachas, vidas ni presión de tiempo | HECHO VERIFICADO |
| Creaciones solo en el dispositivo | HECHO VERIFICADO: IndexedDB local |
| Sin conexiones a terceros | **No se cumple:** las fuentes se piden a Google |
| Sonido y movimiento desactivables | VALIDADO: ajustes separados en la zona de adultos |
| Sin destellos | Sin medir formalmente |

## Candado de adultos

**HECHO VERIFICADO:** pide mantener pulsado 2,5 segundos y luego tocar un círculo rojo y un triángulo rojo, con la instrucción escrita. Hasta RECOVERY-01 era imposible pasarlo con ratón, porque un dibujo tapaba el botón. **VALIDADO:** corregido.

**HIPÓTESIS:** frena toques accidentales, pero un niño que haya visto la secuencia la repetirá, porque siempre es la misma. **PROPUESTA:** una pregunta que cambie en cada intento, y doble confirmación para borrar todo.

## Riesgos abiertos

| Riesgo | Acción propuesta |
|---|---|
| Google recibe la dirección IP al cargar las fuentes | Incluir las fuentes en el juego |
| La pantalla dice «Guardado» aunque el almacenamiento falle | Avisar al adulto con claridad |
| Sin copia de seguridad: borrar datos del navegador borra todo | Exportar e importar en la zona de adultos |
| `.antigravity/` expone registros de trabajo en un repositorio público | Decisión del propietario |
| El servidor de desarrollo se abre a toda la red, con una versión de Vite con avisos críticos | Actualizar Vite y usar solo este equipo por defecto |

## Antes de publicar

Revisar los requisitos vigentes de COPPA, GDPR-K, la norma chilena de datos personales y las políticas para familias de Google Play y App Store. **No se ha hecho esa revisión legal.** Falta también un archivo LICENSE: 64 archivos declaran Apache-2.0, lo que permitiría a terceros usar ese código.

## Inteligencia artificial

Ninguna función actual la usa. Cualquier ayuda futura será primero determinista y local (piezas que encajan, guía de simetría). La idea siempre es del niño.
