# ZENEX study

ZENEX study ist eine deutschsprachige Lernplattform für Lernpläne, Karteikarten, Quizze, Dokumente und Fortschrittsübersichten. Die Weboberfläche basiert auf React und Vite; die Android-App verwendet Capacitor.

## Voraussetzungen

- Node.js 20 oder neuer und npm
- Für Android: Android Studio mit Android SDK Platform 35, Build Tools und JDK 21

## Entwicklung

```bash
npm ci
npm run dev
```

## Qualität prüfen

```bash
npm test
npm run lint
npm run build
```

## Android-App bauen

Die Capacitor-Einstellungen stehen in [`capacitor.config.ts`](capacitor.config.ts). Nach einer Webänderung müssen Webbuild und Capacitor-Synchronisierung erneut laufen:

```bash
npm run android:sync
```

Öffne anschließend `android/` in Android Studio und erstelle unter **Build > Build Bundle(s) / APK(s) > Build APK(s)** eine installierbare Debug-APK. Alternativ unter Windows:

```powershell
$env:JAVA_HOME = "$env:ProgramFiles\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
.\android\gradlew.bat --no-daemon assembleDebug
```

Die Datei liegt nach dem Build unter `android/app/build/outputs/apk/debug/app-debug.apk`. Details zu Build, Installation und Release stehen in [`docs/ANDROID.md`](docs/ANDROID.md).

**Android-APK:** Der lokale UI-Testbuild v1.2.0 wird nach erfolgreichem Build unter `release/` abgelegt. Das öffentliche Release v1.1.0 ist [hier](https://github.com/Baschar2010/ZENEX-study/releases/download/v1.1.0/ZENEX-study-1.1.0-debug.apk) verfügbar.

Die lokale APK und die Prüfgrenzen stehen in [`docs/QUALITY_ASSURANCE.md`](docs/QUALITY_ASSURANCE.md).

## Daten und Datenschutz

Lerndaten werden lokal im Browser beziehungsweise im App-WebView gespeichert. Die App benötigt eine Internetverbindung für Online-Inhalte und KI-Funktionen. KI-Anbieter und Schlüssel werden in den App-Einstellungen verwaltet. Lege keine echten Schlüssel in `.env`, Git oder öffentliche Dokumentation.

## Lizenz

Es wurde noch keine Lizenz festgelegt.

