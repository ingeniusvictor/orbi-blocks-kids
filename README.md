# ORBI BLOCKS KIDS 🧱🌟

**“Imagina. Construye. Juega.”**  
*Un espacio de construcción 3D amplio, accesible y centrado en la creatividad para jugar libremente con bloques digitales.*

---

## 🚀 Resumen Ejecutivo

**ORBI BLOCKS KIDS** es una aplicación web interactiva diseñada para niños de 3 a 8 años que les permite experimentar la diversión del juego de construcción libre de forma 100% digital, gratuita y segura. Inspirada en la simplicidad táctil de los bloques de plástico reales (como cubos y rampas), esta plataforma ofrece una experiencia cuidada, sin frustraciones y centrada en la imaginación del niño.

Siguiendo las directrices del proyecto y el canon de calidad **ORBI Playroom**, la aplicación es completamente privada:
- **Sin backend** ni registro de datos personales.
- **Sin publicidad** o enlaces externos accidentales.
- **Sin mecánicas de presión** (vidas, temporizadores o rachas obligatorias).
- **100% Local-first:** Todo se guarda localmente en el navegador del dispositivo del usuario.

---

## 🛠️ Arquitectura de Software

La aplicación está construida con un stack moderno y eficiente para garantizar 60 FPS de rendimiento en tabletas, móviles y navegadores de escritorio:

```
src/
├── app/
│   └── App.tsx               # Coordinador central de rutas y vistas
├── components/
│   ├── BlockRenderer.tsx     # Renderizado vectorial SVG (3D-bevel, stud, patterns)
│   └── OrbiKidsComponents.tsx# Botones interactivos, tarjetas, modals y Toasts
├── data/
│   ├── backgrounds.ts        # Temas de escenario (Mesa, Prado, Cielo, Espacio)
│   ├── blockCatalog.ts       # 10 piezas originales modeladas en cuadrícula
│   └── colorCatalog.ts       # 11 colores brillantes con patrones de accesibilidad
├── features/
│   ├── adults/
│   │   └── AdultsView.tsx    # Portal de padres con controles de sonido y créditos
│   ├── builder/
│   │   ├── engine/
│   │   │   └── builderEngine.ts # Motor lógico de colisiones y transformaciones 2D
│   │   └── WorkstationView.tsx # Taller principal y gestor de pointer events
│   ├── gallery/
│   │   └── GalleryView.tsx   # Galería de construcciones locales con minimapa vectorial
│   └── home/
│       └── HomeView.tsx      # Lobby principal con parental gate interactivo
├── hooks/
│   └── useReducedMotion.ts   # Soporte para accesibilidad y movimiento reducido
├── shared/
│   ├── audio/
│   │   └── SoundManager.ts   # Sintetizador con Web Audio API (cero descargas mp3)
│   └── persistence/
│       └── indexedDb.ts      # Persistencia local con IndexedDB y fallback de memoria
└── tests/
    └── engine.test.ts        # Suite de pruebas unitarias lógicas
```

---

## ✨ Características y Decisiones de Diseño Clave

### 1. Motor de Construcción SVG Responsivo
No se utiliza un motor 3D pesado. En su lugar, el tablero es una superficie **SVG responsiva** con una cuadrícula de `16`x`12` y viewBox ajustable. Los bloques son grupos de vectores renderizados con:
- Esquinas ultra-redondeadas para una estética amigable e infantil.
- Biselados sombreados (Bevel Highlights) que otorgan volumen 3D realista.
- Conectores/studs circulares táctiles.
- Especialización geométrica: ruedas de caucho realistas, ventanas de cristal celeste templado, rampas poligonales lisas y arcos de puente curvos.

### 2. Sintetizador de Sonido (Web Audio API)
Para asegurar que la aplicación cargue de forma instantánea y funcione sin conexión sin depender de la carga de archivos `.mp3` externos (que a menudo fallan o se demoran), implementamos un sintetizador que genera ondas sonoras puras en tiempo real:
- **Pick:** Rampa de frecuencia triangular rápida (250Hz a 420Hz).
- **Snap:** Onda sinusoidal ágil simulando una burbuja alegre (480Hz a 720Hz).
- **Delete:** Rampa descendente de diente de sierra (300Hz a 100Hz).
- **Save/Celebration:** Arpegios armónicos ascendentes que imitan un carillón mágico.
- **Ambient Wind-Chimes:** Notas aleatorias de la escala pentatónica de Sol con volumen muy tenue, simulando campanillas de viento de fondo si la música está activa.

### 3. Puerta de Seguridad para Padres (Parental Gate)
El botón "Adultos" de la pantalla de bienvenida cuenta con un cerrojo que los niños pequeños no pueden activar por accidente:
1. **Paso 1:** Mantener presionado un candado de seguridad circular durante **3 segundos** seguidos mientras se llena un anillo indicador naranja.
2. **Paso 2 (Asociación Cognitiva):** Resolver una pequeña prueba de secuencia táctil seleccionando el **Círculo Rojo 🔴** y el **Triángulo Rojo 🔺** de una lista de 4 formas geométricas flotantes.

### 4. Accesibilidad Total e Inclusión (Color-Vision Diversity)
Para niños que tienen dificultades distinguiendo colores, cada swatch de color se asocia con un patrón geométrico interactivo (puntos, rayas diagonales, ondas) impreso sutilmente en la superficie del bloque SVG, evitando que dependan exclusivamente del color de la pieza.  
Asimismo, se soporta de forma nativa la preferencia **Prefers Reduced Motion** (configurable en el panel de adultos o leída del sistema operativo) para desactivar animaciones decorativas flotantes que puedan causar estimulación excesiva.

---

## 🧪 Pruebas Unitarias e Integración

La lógica interna de colisiones, rotación y snap está cubierta por una completa suite de pruebas en `src/tests/` dividida en dos suites principales:
- `engine.test.ts`: 31 pruebas unitarias para el motor geométrico, lógica de clamping, rotación de dimensiones, colisiones y persistencia/historial.
- `components.test.tsx`: 9 pruebas de integración utilizando React Testing Library y jsdom para verificar flujos de usuario (creación de bloques, rotación de bloques en UI, cambio de color, deshacer/rehacer, gate parental de seguridad, galería y reducción de movimiento).

---

## ⌨️ Comandos Disponibles

El proyecto se gestiona con scripts estándar de npm:

- **Instalar dependencias:** `npm install`
- **Iniciar servidor de desarrollo:** `npm run dev` (Corre en el puerto `3000` con host `0.0.0.0` para la visualización en AI Studio).
- **Compilar para producción:** `npm run build` (Genera estáticos optimizados en `dist/`).
- **Verificar tipos de TypeScript:** `npm run typecheck` (Ejecuta `tsc --noEmit`).
- **Analizar con ESLint (Linter):** `npm run lint` (Ejecuta `eslint src`).
- **Ejecutar pruebas unitarias (Vitest):** `npm run test` (Modo interactivo/watch).
- **Ejecutar pruebas unitarias en un solo ciclo:** `npm run test:run` (Modo CI/ejecución única).

---

## 🎨 Créditos y Declaraciones de Propiedad

**Concepto, dirección creativa y universo:**  
Víctor M. León / ORBI Ecosystem.

**Co-diseño, arquitectura funcional y QA:**  
ChatGPT / OpenAI.

**Implementación asistida:**  
Google AI Studio.

---

## 🔒 Privacidad y Declaraciones de Seguridad Infantil

- **100% Local-first:** Sin bases de datos remotas ni almacenamiento en servidores externos. Todo se almacena localmente en el navegador del dispositivo mediante IndexedDB (con fallback en memoria).
- **Sin backend:** No se recopilan datos, direcciones de correo, nombres ni cuentas infantiles.
- **Sin publicidad ni rastreadores:** No incluye integraciones con redes publicitarias ni herramientas de telemetría.
- **Sin fotografías privadas ni marcas comerciales:** No contiene imágenes familiares ni logotipos protegidos de marcas existentes de juguetes (como Lego, Duplo o Playmobil). Las geometrías de las piezas, colores y el SoundManager de ondas sintéticas son creaciones conceptuales 100% originales.
- **Versión Actual:** `v0.2.2a2-physical-fidelity-final-qa-lock`
