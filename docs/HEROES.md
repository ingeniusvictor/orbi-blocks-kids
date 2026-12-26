# Héroes de los mundos

Cada mundo tiene un héroe gigante de su energía junto a su lugar especial. Ocho usan ya los modelos GLB del director. **Faltan FOTON y GAIA**, que siguen con una figura de bloques.

## Qué hace falta

| Tema | Lo que sirve |
|---|---|
| Archivos | Un `.glb` por energía: foton, hydro, aero, termo, magne, aton, kinetrix, h2nova, quantum y gaia. Block City puede llevar a ENERGY |
| Compresión | GLB normal, con sus texturas dentro. Sin Draco, Meshopt ni KTX2 |
| Tamaño | Mejor unos pocos MB por archivo: se descarga al entrar al mundo |
| Medida y posición | Cualquiera. El juego lo apoya en el suelo, lo centra y lo deja con el alto de los demás |
| Animación | Opcional. Si trae una cuyo nombre contiene «idle», se repite |

**Importante:** el repositorio y la web son públicos. Cualquiera podrá descargar los modelos que se publiquen.

## Cómo se añade uno

1. Copiar el archivo a `public/heroes/`, por ejemplo `public/heroes/gaia.glb`.
2. Registrarlo en `src/features/wholeWorld/heroes.ts`: `gaia: { file: 'gaia.glb' }`. Si mira hacia otro lado, `turn` lo gira en radianes. Si su animación tiene otro nombre, va en `clip`.

Mientras el modelo carga, su pedestal está vacío. Si falla, sale la figura de bloques.

El juego rebaja el metal de los modelos y los hace brillar un poco con sus propios colores: los mundos no tienen reflejos y sin eso se verían casi negros.
