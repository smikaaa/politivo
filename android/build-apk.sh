#!/bin/bash
# Baut Politivo.apk ohne Android Studio. Unter Ubuntu/Debian einmalig nötig:
#   sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk
set -euo pipefail
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
rm -rf build && mkdir -p build/assets/www build/gen build/classes
[ -f ../update/politivo.update ] || { echo 'Erst npm run build ausführen'; exit 1; }
cp ../update/politivo.update build/assets/www/
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I "$JAR" -J build/gen -F build/roh.apk --min-sdk-version 24 --target-sdk-version 34
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -encoding UTF-8 -d build/classes java/de/politivo/app/*.java $(find build/gen -name '*.java') 2> build/javac.log || { cat build/javac.log; exit 1; }
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/classes
(cd build && aapt add roh.apk classes.dex >/dev/null)
zipalign -f -p 4 build/roh.apk build/aligned.apk
if [ ! -f politivo.keystore ]; then keytool -genkeypair -keystore politivo.keystore -storepass politivo -keypass politivo -alias politivo -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Politivo" 2>/dev/null; fi
apksigner sign --ks politivo.keystore --ks-pass pass:politivo --key-pass pass:politivo --v1-signing-enabled true --v2-signing-enabled true --out ../Politivo.apk build/aligned.apk
rm -f ../Politivo.apk.idsig
echo "Fertig: Politivo.apk ($(du -h ../Politivo.apk | cut -f1))"
