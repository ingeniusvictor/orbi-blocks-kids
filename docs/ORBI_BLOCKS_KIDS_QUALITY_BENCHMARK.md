# Benchmark de calidad

Puntuación de 0 a 100. **Es un juicio profesional apoyado en la auditoría, no una medición**: 50 es «funciona, con carencias claras» y 80 es «comparable a un juego comercial cuidado». Ninguna cifra ha sido contrastada todavía con niños. «Antes» es `6a38e81`; «Hoy» es el final de RECOVERY-01.

| Categoría | Antes | Hoy | Meta | Dependencias |
|---|---|---|---|---|
| Fidelidad de bloques | 60 | 62 | 85 | Materiales |
| Precisión constructiva | 45 | 74 | 90 | ConstructionGraph |
| Variedad de piezas | 55 | 55 | 80 | Catálogo paramétrico |
| Calidad gráfica | 35 | 50 | 80 | Rendimiento |
| Dirección artística | 30 | 47 | 80 | Decisión del director creativo |
| Materiales y texturas | 30 | 30 | 75 | Calidad gráfica |
| Animaciones | 25 | 25 | 75 | Living Builds |
| Audio | 25 | 28 | 75 | Ninguna |
| Interfaz infantil | 35 | 42 | 85 | Pruebas con Máximo |
| Facilidad de aprendizaje | 40 | 42 | 85 | Interfaz infantil |
| Libertad creativa | 55 | 62 | 85 | Mundos amplios |
| Diversión | 40 | 45 | 85 | Living Builds |
| Exploración | 10 | 10 | 70 | Living Builds, mundos |
| Profundidad de mecanismos | 15 | 15 | 70 | ConstructionGraph |
| Seguridad | 60 | 66 | 90 | Fuentes, dependencias, copia de seguridad |
| Arquitectura técnica | 45 | 55 | 80 | Extracción por partes |
| Rendimiento | 30 | 68 | 85 | Medición en tabletas |
| Escalabilidad | 25 | 50 | 80 | Instancias y carga por zonas |
| Accesibilidad | 30 | 35 | 75 | Interfaz infantil |
| Participación familiar | 20 | 24 | 70 | Exportación, copia de seguridad |
| Originalidad | 55 | 58 | 80 | Energías vivas |

## Detalle por categoría

En cada una: problema principal · referente · estrategia · criterio de aceptación.

1. **Fidelidad de bloques.** Material plano · maxi bloques físicos · reflejos de entorno y borde constante · comparada con una foto, una persona reconoce el tipo de pieza en 9 de 10 casos.
2. **Precisión constructiva.** Inclinaciones aproximadas y grupos que no se mueven juntos · bloques físicos · grafo de conexiones · ninguna diferencia entre dibujo y lógica en todo el catálogo y giros.
3. **Variedad de piezas.** 86 piezas; naturaleza y criaturas casi vacías · catálogos de maxi bloques · piezas por parámetros · 200 piezas sin código propio por pieza.
4. **Calidad gráfica.** Sin luz de entorno ni suavizado de sombras · juegos de construcción premium · mapa de entorno y tres perfiles · 60 FPS con 200 piezas en la tableta de referencia.
5. **Dirección artística.** Mundos de rectángulos de color · dioramas de juguete · rehacer un mundo piloto completo · elección del director entre tres propuestas.
6. **Materiales y texturas.** Un solo plástico · juguetes reales · biblioteca de 8 materiales por parámetros · distinguibles a simple vista.
7. **Animaciones.** Encajar no se siente · juguetes físicos · caída, rebote mínimo y brillo al encajar · se respetan con movimiento reducido.
8. **Audio.** Sonidos siempre iguales · juguetes de encaje · variaciones y capas · 5 minutos de juego sin fatiga según la familia.
9. **Interfaz infantil.** Texto de 8 a 10 px, ejes X/Y/Z y muchos botones · aplicaciones para preescolar · nivel «Pequeño constructor» · Máximo coloca 5 piezas sin ayuda.
10. **Facilidad de aprendizaje.** Sin tutorial visual · juguetes sin manual · mano animada que enseña una vez · primera pieza en menos de 30 segundos.
11. **Libertad creativa.** Mesa limitada · Minecraft · mundos por zonas · construir en 128x128 sin perder fluidez.
12. **Diversión.** Al terminar, no ocurre nada · juego simbólico infantil · automóvil conducible · el niño vuelve a construir por iniciativa propia.
13. **Exploración.** Solo cámara orbital · Minecraft · cámara de vehículo y luego de personaje · recorrer una creación propia.
14. **Profundidad de mecanismos.** Bisagras y ejes sin juego · juguetes técnicos · componentes funcionales pequeños · rueda, eje, bisagra y hélice operativos.
15. **Seguridad.** Fuentes de terceros y avisos de dependencias · normas para apps infantiles · ver el documento de seguridad · cero conexiones externas y cero avisos altos.
16. **Arquitectura técnica.** Dos archivos con 12.800 líneas · separación por capas · extracción con pruebas · ningún archivo sobre 1.500 líneas.
17. **Rendimiento.** Sin datos de móviles · 60 FPS · instancias · 600 piezas a 60 FPS en Intel UHD (hoy 31).
18. **Escalabilidad.** 1.097 llamadas de dibujo con 600 piezas · mundos por zonas · instancias por tipo · 2.000 piezas a 30 FPS.
19. **Accesibilidad.** Los nombres de color no tienen patrón visible en 3D · pautas WCAG · símbolo por energía y botones de 48 px · uso completo sin leer.
20. **Participación familiar.** No se puede compartir ni respaldar · juego en familia · foto, copia de seguridad y turnos · exportar e importar sin pérdida.
21. **Originalidad.** Las energías son solo color · universo ORBI · energías que dan vida · reconocible sin logotipo.
