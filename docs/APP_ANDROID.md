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

## Privacidad

El texto es uno solo: `public/privacidad.html`. Queda en `https://orbi-blocks-kids.vercel.app/privacidad.html`, la dirección que pide Google Play, y el juego lo muestra en la zona de adultos sin usar internet. Si cambia lo que se guarda, los permisos o la conexión, se cambia ahí en la misma versión.

## Modelos de los héroes

Los nueve héroes con modelo 3D (todos menos GAIA y ENERGY) se hicieron con el plan gratis de Tripo. Según las [condiciones de Tripo](https://www.tripo3d.ai/terms) del 13 de noviembre de 2026, punto 5.2.1, se pueden usar en un producto comercial sin pagar ni nombrarlos, pero cualquiera puede usar esos mismos modelos. Su página de precios todavía dice «uso no comercial». Lo que se genere con un plan pagado sí es exclusivo (5.2.2); contratarlo después no cambia los modelos ya hechos.

## Falta para publicar en Google Play

1. Probar en tabletas reales.
2. Dejar publicada la página de privacidad.
3. Crear la app en Play Console con la ficha, las imágenes y las respuestas del documento de campaña.
4. Prueba cerrada, si la cuenta de desarrollador la exige.
