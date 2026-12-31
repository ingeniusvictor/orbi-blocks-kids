#!/bin/bash
# ORBI Blocks Kids · © 2026 ORBI Ecosystem SpA · Creado por Victor Marcel León Pacheco. Todos los derechos reservados.
# Arma la app Android en Linux sin Gradle: APK para instalar y AAB para Google Play, las dos con la llave del titular.
#
# Necesita: aapt aapt2 apksigner zipalign dalvik-exchange android-sdk-platform-23 y un JDK.
# REGLA: cada versión nueva es una actualización. Mismo paquete, misma llave y `code` de version.json siempre mayor.
#
# La llave NO está en el repositorio. Va en android/keys/ (carpeta ignorada por git):
#   blocks-kids-release.keystore   y   pass.txt (solo la contraseña)
# Nunca firmes con otra: Android la trataría como otra app y no podría actualizar la instalada.
set -euo pipefail
cd "$(dirname "$0")"; A=$(pwd); ROOT=$(cd .. && pwd); B=$A/build
PKG=com.orbiecosystem.blockskids; ALIAS=blockskids; KS=$A/keys/blocks-kids-release.keystore
fail() { echo "ERROR: $1" >&2; exit 1; }
[ -f "$KS" ] && [ -s "$A/keys/pass.txt" ] || fail "falta la llave del titular en android/keys/."
[ -s "$A/certificado.txt" ] || fail "falta android/certificado.txt con la huella de la llave."
PASS=file:$A/keys/pass.txt; CERT_OK=$(tr -d ':\n ' < "$A/certificado.txt" | tr 'A-F' 'a-f')
VC=$(node -p "require('$ROOT/version.json').code"); VN=$(node -p "require('$ROOT/version.json').name")
LAST=$(cat "$A/last_version_code" 2>/dev/null || echo 0)
[ "$VC" -ge "$LAST" ] || fail "version.json tiene code $VC y ya se entregó la $LAST. Súbelo antes de armar."

(cd "$ROOT" && npm run build)
rm -rf "$B"; mkdir -p "$B"/{gen,obj,bin,assets,stubs}
sed -e "s/{{VERSION_CODE}}/$VC/" -e "s/{{VERSION_NAME}}/$VN/" "$A/AndroidManifest.template.xml" > "$B/AndroidManifest.xml"
sed -e "s/{{VERSION_NAME}}/$VN/" "$A/LEGAL.template.txt" > "$B/assets/LEGAL.txt"
cp -r "$ROOT/dist" "$B/assets/www"
rm -f "$B"/assets/www/{icono-*.png,manifest.webmanifest} # íconos de la versión web

SDK=${ANDROID_SDK:-/usr/lib/android-sdk}; JAR=$SDK/platforms/android-23/android.jar; BT=$(ls -d "$SDK"/build-tools/* | head -1)
aapt package -f -m -J "$B/gen" -M "$B/AndroidManifest.xml" -S "$A/res" -I "$JAR"
JAVAC="javac -source 8 -target 8 -Xlint:-options -bootclasspath $JAR"
$JAVAC -d "$B/stubs" $(find "$A/stubs" -name '*.java') # clases más nuevas que la API 23: solo para compilar
$JAVAC -classpath "$B/stubs" -d "$B/obj" $(find "$A/src" "$B/gen" -name '*.java')
"$BT/dx" --dex --min-sdk-version=24 --output="$B/bin/classes.dex" "$B/obj"

# APK
aapt package -f -0 arsc -0 mp3 -0 woff2 -0 webp -M "$B/AndroidManifest.xml" -S "$A/res" -A "$B/assets" -I "$JAR" -F "$B/bin/unaligned.apk"
(cd "$B/bin" && aapt add unaligned.apk classes.dex > /dev/null)
zipalign -f -p 4 "$B/bin/unaligned.apk" "$B/bin/aligned.apk"
APK=$B/ORBI_Blocks_Kids_v$VC.apk
apksigner sign --ks "$KS" --ks-pass "$PASS" --ks-key-alias $ALIAS --out "$APK" "$B/bin/aligned.apk"
CERT=$(apksigner verify --print-certs "$APK" | grep -m1 'SHA-256 digest' | awk '{print $NF}')
[ "$CERT" = "$CERT_OK" ] || { rm -f "$APK"; fail "la APK no quedó firmada con la llave del titular."; }
aapt dump badging "$APK" | grep -q "^package: name='$PKG' versionCode='$VC'" || { rm -f "$APK"; fail "el paquete o la versión no calzan."; }

# AAB: recursos en formato proto, módulo base y BundleConfig { bundletool { version } }
X=$B/aab; mkdir -p "$X"/{x,m/base/manifest,m/base/dex}
aapt2 compile --dir "$A/res" -o "$X/res.zip"
aapt2 link --proto-format -o "$X/proto.apk" -I "$JAR" --manifest "$B/AndroidManifest.xml" --min-sdk-version 24 --target-sdk-version 36 --version-code "$VC" --version-name "$VN" "$X/res.zip"
(cd "$X/x" && unzip -q ../proto.apk)
mv "$X/x/AndroidManifest.xml" "$X/m/base/manifest/"; mv "$X/x/resources.pb" "$X/x/res" "$X/m/base/"
cp "$B/bin/classes.dex" "$X/m/base/dex/"; cp -r "$B/assets" "$X/m/base/assets"
node -e "const v=Buffer.from('1.18.1'),i=Buffer.concat([Buffer.from([18,v.length]),v]);require('fs').writeFileSync('$X/m/BundleConfig.pb',Buffer.concat([Buffer.from([10,i.length]),i]))"
AAB=$B/ORBI_Blocks_Kids_v$VC.aab
(cd "$X/m" && zip -q -r -X -D "$AAB" BundleConfig.pb base)
jarsigner -keystore "$KS" -storetype PKCS12 -storepass:file "$A/keys/pass.txt" -sigalg SHA256withRSA -digestalg SHA-256 "$AAB" $ALIAS > /dev/null
CERT=$(keytool -printcert -jarfile "$AAB" | grep -m1 'SHA256:' | awk '{print $2}' | tr -d ':' | tr 'A-F' 'a-f')
[ "$CERT" = "$CERT_OK" ] || { rm -f "$AAB"; fail "el AAB no quedó firmado con la llave del titular."; }

echo "$VC" > "$A/last_version_code"
ls -lh "$APK" "$AAB"
echo "Lista la versión $VC ($VN) de $PKG, firmada por el titular."
