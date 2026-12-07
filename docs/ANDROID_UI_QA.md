# Mobile Android UI-Prüfung

## Änderungen in v1.2.0

- Smartphone-Shell mit eigenem scrollbarem Inhaltsbereich und fixer fünfteiliger unterer Navigation.
- Bereiche: Startseite, Lernen, Erstellen (Arbeitsblätter), Dokumente und Fortschritt. Der KI-Lernlehrer ist zusätzlich über die KI-Schaltfläche in der Kopfleiste erreichbar.
- Safe-Area-Abstände für Status- und Navigationsleisten, größere Touch-Ziele, mindestens 16 px Eingabeschrift sowie Tastaturverhalten mit ausgeblendeter unterer Navigation.
- Einspaltige Anordnung der Hauptseiten und Dialoge als untere Sheets auf schmalen Displays.
- Android-Zurücknavigation führt aus Detailansichten zu ihrer Liste und aus Karten-/Quizlisten zum Lernen zurück.

## Prüfergebnisse und Grenzen

- Automatisierte Unit-/Komponententests, Typecheck und ESLint siehe Prüfprotokoll.
- Quellcode und Styles für breite und schmale Viewports sowie Querformatregeln wurden geprüft.
- In dieser Umgebung war kein Android-Emulator verfügbar (`emulator.exe` fehlt; `adb` ist nicht im PATH). Die lokale Browser-Vorschau war aus der Browser-Sandbox nicht erreichbar. Es liegen daher keine visuellen Screenshots, UI-Automationsergebnisse oder Installations-/Startprüfung auf Redmi Note 14 Pro vor.
- Tastatur-, Systemleisten- und Querformatverhalten benötigen vor einer öffentlichen Freigabe einen Gerätetest.

## Gerätetest-Nachtrag

- Kompatibilitätsprüfung gegen die lokale v1.1.0-APK: gleiche Paket-ID und derselbe SHA-256-Fingerabdruck des Debug-Zertifikats; v1.2.0 hat den höheren VersionCode 3 gegenüber 2. Damit ist ein Update ohne Datenlöschung grundsätzlich kompatibel, sofern auf dem Smartphone tatsächlich diese v1.1.0-Debug-APK installiert ist. Die dort installierte Version kann ohne ADB-Verbindung nicht ausgelesen werden.
- `adb devices -l` lieferte in dieser Umgebung kein Ergebnis und blieb auch mit einem separaten ADB-Port hängen. Kein Emulator/AVD ist vorhanden. Es wurde deshalb keine Installation oder App-Start ausgeführt und kein Nutzerdatenspeicher verändert.
- Die alternative lokale Browser-Vorschau war bereits nicht erreichbar; Playwright/Puppeteer ist im Projekt nicht installiert. Somit konnten keine UI-Screenshots, Bereichsnavigation, Tastatur-/Zurücktests oder Logcat-Absturzprüfung erstellt werden.
- Keine Korrektur aus einem Gerätetest erforderlich oder vorgenommen; keine Veröffentlichung.
