# App Android

El juego web empaquetado en una app propia. No usa internet ni pide permisos.

| Dato | Valor |
|---|---|
| Paquete | `com.orbiecosystem.blockskids` (no se puede cambiar después de publicar) |
| Android | 7 o posterior; pensado para la API 36 |
| Motor web | Android System WebView 111 o posterior; si es más viejo, la app lo avisa |
| Versión | `version.json`: `code` sube en cada entrega y `name` es para las personas |

## Armar

```
sudo apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk-headless
npm ci
android/build.sh
```

Deja en `android/build/` la APK (para instalar a mano) y el AAB (para Google Play). El guion se detiene si falta la llave, si el paquete cambia o si `code` es menor que el último entregado.

## La llave

Va en `android/keys/`, que git ignora: `blocks-kids-release.keystore` y `pass.txt`. La tiene Victor. Su huella está en `android/certificado.txt`.

**Sin esa llave no se puede actualizar la app instalada.** Si falta, hay que pedírsela a él, nunca crear otra.

## Qué hace la parte de Android

`MainActivity.java` sirve los archivos desde la propia app, oculta las barras, maneja Atrás, guarda la copia de seguridad donde elija el adulto, mantiene la pantalla encendida mientras se juega y vuelve a abrir el juego más liviano si la tableta se queda sin memoria.

## Ícono

`scripts/icono/dibujar.py` lo dibuja en 3D con Blender y `scripts/icono/armar.py` escribe todas las medidas.

## Falta para publicar en Google Play

1. Probar en tabletas reales.
2. Política de privacidad con dirección web. Es obligatoria en apps para niños.
3. Ficha: textos, capturas, imagen destacada y cuestionarios de contenido y público infantil.
4. Prueba cerrada, si la cuenta de desarrollador la exige.
