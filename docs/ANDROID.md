# Android-Build und Veröffentlichung

## Projektkonfiguration

- App-ID: `de.baschar2010.zenexstudy`
- Anzeigename: `ZENEX study`
- Webverzeichnis: `dist`
- Mindestversion: Android 6.0 (API 23)
- Ziel-/Compile-SDK: API 35
- Version: `1.2.0` (VersionCode `3`, lokaler UI-Testbuild)

`npm run android:sync` baut zunächst die Web-App und synchronisiert sie mit den Capacitor-Plugins in `android/`. Nach Änderungen an nativen Plugins oder Capacitor-Einstellungen diesen Befehl erneut ausführen.

## Debug-APK erstellen

1. Installiere Android Studio und Android SDK Platform 35 sowie Build Tools 35.
2. Installiere Java 21 oder nutze das JBR in Android Studio.
3. Führe im Projektstamm `npm ci` und `npm run android:sync` aus.
4. Baue die APK über Android Studio (**Build > Build Bundle(s) / APK(s) > Build APK(s)**) oder Windows PowerShell:

   ```powershell
   $env:JAVA_HOME = "$env:ProgramFiles\Android\Android Studio\jbr"
   $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
   .\android\gradlew.bat --no-daemon assembleDebug
   ```

Die Debug-APK wird erzeugt unter `android/app/build/outputs/apk/debug/app-debug.apk`. Sie ist mit dem Android-Debug-Schlüssel signiert und kann direkt installiert werden:

```powershell
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

## Auf Gerät prüfen

Mit verbundenem Android-Gerät und aktiviertem USB-Debugging:

```powershell
adb devices
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
adb shell monkey -p de.baschar2010.zenexstudy 1
```

Prüfe Startbildschirm, Navigation, lokale Speicherung und Dokument-/PDF-Ansicht. Android-Emulatoren lassen sich im Android Studio Device Manager anlegen. Ein erfolgreiches Gradle-Build allein ersetzt keinen Starttest auf einem Gerät.

## Release-APK

Eine Debug-APK ist für Installation und Vorschau bestimmt. Für ein öffentlich verteiltes Update brauchst du einen dauerhaft gesicherten Release-Schlüssel. Erzeuge in Android Studio einen signierten Build unter **Build > Generate Signed Bundle / APK > APK**. Bewahre Keystore und Passwörter außerhalb des Repositorys auf und sichere sie separat. Erhöhe vor jedem Update `versionCode` und `versionName` in `android/app/build.gradle`.

## GitHub-Release

Die in diesem Projekt bereitgestellte Datei ist ein Debug-Testbuild (für v1.1.0 unter `release/`). Für ein Update von v1.0.0 wurde dieselbe Android-Debug-Signatur verifiziert. Dies ist kein dauerhaft gesicherter Produktionsschlüssel. Für langfristig verteilte Updates muss derselbe sichere Release-Keystore dauerhaft aufbewahrt und für alle Versionen verwendet werden.

Veröffentliche eine geprüfte APK als Release-Asset, beispielsweise mit GitHub CLI:

```powershell
gh auth status
gh release create v1.1.0 release\ZENEX-study-1.1.0-debug.apk `
  --repo Baschar2010/ZENEX-study --title "ZENEX study 1.1.0" `
  --notes-file docs\RELEASE_NOTES.md
```

Kennzeichne eine Debug-APK im Release klar als Testbuild. Für spätere Versionen Version, APK-Dateiname und `versionCode` gemeinsam erhöhen.

