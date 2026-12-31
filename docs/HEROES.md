# Héroes de los mundos

Cada mundo tiene un héroe de su energía. Nueve usan los modelos GLB del director, Block City tiene a ENERGY hecho de bloques y **falta GAIA**, que sigue siendo una chispa.

## Qué hacen

- **En su pedestal** son gigantes: saludan, piensan, bailan y miran a quien juega.
- **Vuelan por el mundo**, más chicos, para mirar lo que se construye. Se ponen al fondo y a un lado, por encima de los techos.
- **Acompañan a ENERGY** cuando pasea, conduce o vuela.
- **Hacen cosas con el niño** si se los toca: tres construcciones paso a paso, contar, preguntas y su lección de cuatro ventanas, con su energía dibujada alrededor.
- **Proponen** cuando las manos descansan: un dibujo, su voz y «¡Vamos!».
- Con movimiento reducido se quedan de pie, y enseñan igual.

## Qué hace falta para añadir uno

| Tema | Lo que sirve |
|---|---|
| Archivo | Un `.glb` normal, con sus texturas dentro. Sin Draco, Meshopt ni KTX2 |
| Tamaño | Mejor menos de 4 MB: se descarga al entrar al mundo |
| Postura | De pie, con los brazos separados del cuerpo y de la cabeza. Si dos partes se tocan, al moverse se estiran |
| Huesos y animación | No hacen falta: se los pone el paso siguiente |

**Importante:** el repositorio y la web son públicos. Cualquiera podrá descargar los modelos que se publiquen.

## Cómo se añade

1. Poner los huesos con `scripts/heroes/rig.py` (Python con numpy y scipy). En `HEROES` se anota dónde tiene los hombros, codos, manos, caderas, rodillas y pies; el archivo explica cada medida. `python3 rig.py <carpeta con los originales> <carpeta de salida>`.
2. Copiar el resultado a `public/heroes/`, por ejemplo `public/heroes/gaia.glb`.
3. Registrarlo en `src/features/wholeWorld/heroes.ts`: `gaia: { file: 'gaia.glb' }`. Con `straight: true` si se esculpió corriendo.

Todos los movimientos funcionan sin escribir nada más. Mientras el modelo carga, su pedestal está vacío. Si falla o no tiene huesos, sale la figura de bloques.

El juego rebaja el metal de los modelos y los hace brillar un poco con sus propios colores: los mundos no tienen reflejos y sin eso se verían casi negros.

## Las voces

Lo que cuentan está en `src/features/heroTalk/lessons.ts`; lo que construyen, preguntan y enseñan a hacer, en `src/features/guide` (`builds.ts`, `questions.ts`, `maths.ts`, `skills.ts` y `guideLines.ts`), y lo de los vecinos en `src/features/neighbours/wishes.ts`. Las grabaciones están en `public/voces`, una carpeta por personaje.

- **Cambiar una frase:** editarla y ejecutar `python3 scripts/voces/grabar.py <carpeta del modelo>`. Solo graba lo que cambió. Mientras tanto esa frase la dice la voz del aparato, y una prueba avisa.
- **Cambiar una voz:** ajustar su línea en `VOICES`, dentro de ese archivo (mezcla, velocidad y tono), y grabar con `--todo`.
- **Usar una voz humana:** reemplazar los `.mp3` con el mismo nombre. No hay que tocar nada más.
