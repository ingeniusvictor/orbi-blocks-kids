# Hoja de ruta

Todo lo que no figura como VALIDADO es **PROPUESTA**. Se avanza por módulos pequeños que se pueden jugar.

## Cambio respecto al plan inicial

El automóvil conducible (F3) pasa **antes** que el pulido gráfico completo (F2). Motivo: hoy la mayor carencia no es el aspecto, sino que al terminar de construir no ocurre nada. Un piloto pequeño valida la idea central del juego y dirá qué arte y qué sonido hacen falta.

| Orden | Módulo | Contenido | Se acepta cuando |
|---|---|---|---|
| ✅ | **F0 RECOVERY-01** | Auditoría, guardado, geometría, mundos y rendimiento | VALIDADO, ver el informe de regresión |
| ✅ | **Cierre de seguridad** | Actualizar Vite, fuentes dentro del juego, aviso real si falla el guardado | VALIDADO: cero avisos de `npm audit` y cero conexiones externas |
| 🟡 | **F3 piloto: mi auto anda** | Reconocer chasis con ruedas, botón ▶, conducir y volver a construir | Diez autos distintos se conducen y la creación no cambia: VALIDADO. **Falta** probarlo con Máximo y en una tableta |
| 🟡 | **Pequeño constructor** | Bandeja corta, botones de 48 px o más, sin ejes, mesa siempre visible en móvil | Construido y VALIDADO con toques simulados. **Falta** lo que lo aprueba: Máximo coloca 5 piezas sin ayuda |
| 4 | **F2 tacto** | Animación y sonido de encaje, reflejos de entorno | Hecho y medido (39 FPS con 600 piezas en Intel). **Falta la prueba:** que se prefiera a ciegas a la versión previa |
| 🟡 | **Multiverso y misiones** | Mapa 3D de once mundos, paisajes, una idea por mundo y versión web | Construido y VALIDADO con toques simulados. **Falta** probarlo con Máximo, aprobar el arte y publicarlo en Vercel |
| 🟡 | **Mundos enteros** | Once mundos de 96x80 donde se construye en todo el suelo, con un héroe que vuela y enseña | VALIDADO con toques simulados. **Faltan** el modelo de GAIA, que el paisaje sea sólido y probarlo con Máximo |
| 🟡 | **F1 Block System** | Mover conjuntos y 36 figuras listas: hecho y VALIDADO en Chrome con mouse y toques simulados. Pendiente: ConstructionGraph y piezas por parámetros | 200 piezas; una torre se mueve entera. **Falta** que Máximo arme una ciudad con las figuras |
| 6 | **F4 un mundo completo** | Un solo mundo rehecho a fondo; HYDRO es candidato por tener más base | Aprobación del director creativo |
| 🟡 | **F5 exploración** | Paseo por la creación con ENERGY, diez chispas que buscar, volar, subirse a los vehículos, figuras que responden, noche, vecinos, casas por dentro y construir mientras se pasea: hecho y VALIDADO en Chrome con entradas simuladas | Recorrer una ciudad propia. **Falta** que Máximo lo haga sin ayuda |
| 🟡 | **F6 aprender y familia** | Lecciones de las once energías, primeros pasos con una mano que señala, 33 construcciones con los héroes, contar con bloques, 33 preguntas, «Mis figuras» y copia de seguridad: hecho y VALIDADO con toques simulados. Pendiente: corregir números y letras, foto y turnos | Las 37 guías de números y letras se pueden construir. **Falta** que Máximo haga los primeros pasos solo |
| 9 | **F7 estudio creativo** | Reglas visuales y miniaventuras, siempre locales | Por definir tras F5 |
| 10 | **F8 publicación** | Revisión legal, licencias, tabletas reales | Lista de verificación completa |

## Decisiones que necesitan al propietario

1. ¿Se retira `.antigravity/` del repositorio público? Quitarlo de la rama no borra el historial.
2. ¿Qué licencia tendrá el proyecto? Hoy hay encabezados Apache-2.0 sin archivo de licencia.
3. ¿Qué tableta usa Máximo? Será el dispositivo de referencia.
4. El stash del respaldo local: ¿cuándo se puede revisar en el otro equipo?
