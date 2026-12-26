# ORBI BLOCKS KIDS 🧱🌟

**Construye tu universo.** Diez energías. Infinitas construcciones.

Un constructor 3D de maxi bloques para jugar en familia, inspirado en las creaciones de Máximo, de cuatro años. Funciona en el navegador, sin cuentas, sin publicidad y sin compras. Las creaciones se guardan solo en el dispositivo.

## Qué incluye hoy

- 86 piezas en 11 familias: básicas, tubulares, redondeadas, formas, vehículos, aviación, mecanismos, hábitat, naturaleza, criaturas y especiales.
- 13 mundos con paisaje propio, entre ellos las diez energías ORBI y Block City.
- **Multiverso:** un mapa 3D para viajar entre once mundos, con una idea para construir en cada uno.
- Encaje por conectores, apilado y giros de 45°.
- **Pequeño constructor:** ocho piezas y botones grandes para empezar; el taller completo está a un toque.
- **Pasear con ENERGY:** el robot de ORBI camina, salta y flota por la creación, sube escaleras y entra por las puertas.
- **Chispas escondidas:** una por energía, que ENERGY busca entre lo construido, con pistas de luz y sin reloj.
- **¡A rodar!:** los autos y trenes construidos se conducen por la mesa, sin modificar la creación.
- Tren y avión de ejemplo, guías para números y letras, galería con miniaturas y zona de adultos.

**Todavía no incluye** aviones que vuelen, mecanismos, otros personajes ni sonido grabado. Ver la [hoja de ruta](docs/ORBI_BLOCKS_KIDS_PREMIUM_ROADMAP.md).

## Empezar

```
npm ci
npm run dev
```

Se abre en `http://localhost:5173`. En Windows también sirve `iniciar-juego.bat`.

**En una tableta o teléfono** de la misma red wifi: `npm run tableta` y abre la dirección «Network» que aparece. Entrega el juego compilado a cualquier equipo de esa red, así que úsalo en casa. Las creaciones se guardan en cada dispositivo.

**Versión web en Vercel:** el repositorio ya trae `vercel.json`. En vercel.com, *Add New → Project*, se importa este repositorio y se pulsa *Deploy*, sin cambiar nada. La dirección principal muestra la rama `main`, que todavía tiene la versión anterior; para que muestre otra, se elige en *Settings → Environments → Production → Branch Tracking*. Desde entonces, cada rama que se sube recibe además su propia dirección de prueba. No necesita claves ni variables. Mantén apagadas *Analytics* y la barra de Vercel: el juego bloquea cualquier conexión externa. Pide a los buscadores que no lo muestren (`noindex`) mientras sea una versión de prueba.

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
| [Regresión](docs/ORBI_BLOCKS_KIDS_REGRESSION_REPORT.md) | Antes y después |
| [Decisiones](docs/DECISIONES.md) · [Cambios](CHANGELOG.md) | Registro del proyecto |

## Privacidad

Sin servidor propio, cuentas, publicidad ni telemetría. Ninguna conexión externa: las fuentes de texto (licencia OFL, en `public/licencias/`) vienen con el juego.

## 🎨 Créditos y Declaraciones de Propiedad

**Concepto, dirección creativa y universo:**  
Víctor M. León / ORBI Ecosystem.

**Co-diseño, arquitectura funcional y QA:**  
ChatGPT / OpenAI.

**Implementación asistida:**  
Google AI Studio.
