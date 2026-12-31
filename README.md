# ORBI BLOCKS KIDS 🧱🌟

**Construye tu universo.** Diez energías. Infinitas construcciones.

Un constructor 3D de maxi bloques para jugar en familia, inspirado en las creaciones de Máximo, de cuatro años. Funciona en el navegador, sin cuentas, sin publicidad y sin compras. Las creaciones se guardan solo en el dispositivo.

## Qué incluye hoy

- 86 piezas en 11 familias: básicas, tubulares, redondeadas, formas, vehículos, aviación, mecanismos, hábitat, naturaleza, criaturas y especiales.
- **Mundos enteros:** once lugares donde se construye en todo el suelo: Block City, donde se empieza, y uno por cada energía.
- **Multiverso:** un mapa 3D para viajar entre once mundos, con una idea para construir en cada uno.
- Encaje por conectores, apilado y giros de 45°.
- **Pequeño constructor:** ocho piezas y botones grandes para empezar; el taller completo está a un toque.
- **Pasear con ENERGY:** el robot de ORBI camina, salta y flota por la creación, sube escaleras y entra por las puertas.
- **Chispas escondidas:** una por energía, que ENERGY busca entre lo construido, con pistas de luz y sin reloj.
- **¡A rodar!:** los autos y trenes construidos se conducen por el mundo, sin modificar la creación.
- **¡A volar!:** aviones, helicópteros y cohetes despegan sin poder chocar, y el cohete llega al espacio. ENERGY se sube y se baja de todos.
- **Una ciudad con vida:** las figuras responden al tocarlas y hay día y noche.
- **36 figuras listas:** casas, muebles, vehículos, un castillo o un dinosaurio, para poner donde se quiera, mover enteras o desarmar.
- **Casas por dentro:** se les abre el techo para amoblarlas, y ENERGY entra caminando.
- **Construir paseando:** ENERGY pone bloques y muebles delante de él, sin volver al taller.
- **Mis figuras:** lo que el niño inventa se guarda en el estante y se usa en cualquier mundo.
- **Héroes vivos:** el de cada energía vuela por su mundo, acompaña a ENERGY y enseña con dibujos y su propia voz.
- **Guía para empezar:** una mano muestra cómo se juega, paso a paso, y los héroes construyen con el niño, cuentan y hacen preguntas de su energía.
- **Vecinos:** se mudan a las casas con puerta, pasean y a veces piden algo con un dibujo.
- **Copia de seguridad:** un adulto guarda todo en un archivo y lo lleva a otro dispositivo.
- Guías para números y letras, galería con miniaturas y zona de adultos.

**Todavía no incluye** mecanismos ni música grabada. Ver la [hoja de ruta](docs/ORBI_BLOCKS_KIDS_PREMIUM_ROADMAP.md).

## Empezar

```
npm ci
npm run dev
```

Se abre en `http://localhost:5173`. En Windows también sirve `iniciar-juego.bat`.

**En una tableta o teléfono** de la misma red wifi: `npm run tableta` y abre la dirección «Network» que aparece. Entrega el juego compilado a cualquier equipo de esa red, así que úsalo en casa. Las creaciones se guardan en cada dispositivo.

**App Android:** `android/build.sh` arma la APK para instalar y el AAB para Google Play. Necesita la llave de firma del titular. Ver [App Android](docs/APP_ANDROID.md).

**Versión web en Vercel:** el repositorio ya trae `vercel.json` y no necesita claves ni variables. Los pasos están en [Publicar en Vercel](docs/PUBLICAR_EN_VERCEL.md).

| Comando | Para qué |
|---|---|
| `npm run test:run` | Ejecuta todas las pruebas una vez |
| `npm run typecheck` | Comprueba los tipos |
| `npm run lint` | Revisa el código |
| `npm run build` | Crea la versión de producción en `dist/` |

Añade `?dev=1` a la dirección para ver los paneles técnicos. También se activan en Adultos → Herramientas avanzadas.

## Tecnología

React 19, TypeScript, Three.js, Vite, Tailwind CSS, IndexedDB y Web Audio.

## Documentación

| Documento | Contenido |
|---|---|
| [Auditoría](docs/ORBI_BLOCKS_KIDS_AUDIT.md) | Estado real, defectos y pendientes |
| [Diseño del juego](docs/ORBI_BLOCKS_KIDS_GDD.md) | Visión y mecánicas |
| [Biblia visual](docs/ORBI_BLOCKS_KIDS_VISUAL_BIBLE.md) | Dirección artística |
| [Arquitectura](docs/ORBI_BLOCKS_KIDS_TECHNICAL_ARCHITECTURE.md) | Código, contratos y rendimiento |
| [Construcción](docs/ORBI_BLOCKS_KIDS_CONSTRUCTION_SYSTEM.md) | Encaje, colisiones y giros |
| [Audio](docs/ORBI_BLOCKS_KIDS_AUDIO_DESIGN.md) | Sonido y música |
| [Seguridad infantil](docs/ORBI_BLOCKS_KIDS_CHILD_SAFETY.md) | Requisitos y riesgos |
| [Hoja de ruta](docs/ORBI_BLOCKS_KIDS_PREMIUM_ROADMAP.md) | Próximos módulos |
| [Benchmark](docs/ORBI_BLOCKS_KIDS_QUALITY_BENCHMARK.md) | 21 categorías de calidad |
| [App Android](docs/APP_ANDROID.md) | Armar, firmar, probar y publicar la app |
| [Héroes](docs/HEROES.md) | Qué hacen, cómo añadir un modelo y cómo grabar sus voces |
| [Regresión](docs/ORBI_BLOCKS_KIDS_REGRESSION_REPORT.md) | Antes y después |
| [Decisiones](docs/DECISIONES.md) · [Cambios](CHANGELOG.md) | Registro del proyecto |

## Privacidad

Sin servidor propio, cuentas, publicidad ni telemetría. Ninguna conexión externa: las fuentes de texto (licencia OFL) y las voces grabadas vienen con el juego. Las licencias están en `public/licencias/`.

## 🎨 Créditos y Declaraciones de Propiedad

**Concepto, dirección creativa y universo:**  
Víctor M. León / ORBI Ecosystem.

**Co-diseño, arquitectura funcional y QA:**  
ChatGPT / OpenAI.

**Implementación asistida:**  
Google AI Studio.
