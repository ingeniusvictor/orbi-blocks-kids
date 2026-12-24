# Cambios

## [Sin publicar] Construcciones vivas, 24-12-2026

### Añadido
- Botón **¡A rodar!** cuando la construcción tiene un chasis, o tres o más ruedas sueltas en dos ejes.
- Conducir con botones grandes, varios dedos a la vez, flechas o WASD. Bocina, motor suave y cámara que sigue al vehículo.
- Los vagones enganchados siguen a la locomotora.
- Al volver a construir, todo queda donde estaba: conducir nunca modifica la creación.

### Corregido
- En el tren de ejemplo, la cabina se apoyaba también en el primer vagón. Los vagones están ahora una casilla más atrás.

## [Sin publicar] RECOVERY-01, 24-12-2026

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
