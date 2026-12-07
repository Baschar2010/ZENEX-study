# Qualitätsprüfung ZENEX study 1.1.0

## Prüfumfang

Die automatischen Prüfungen umfassen Generatoren und Offline-Vorlagen, KI-Provider-Verträge mit Mock-HTTP-Antworten, Bildkorrektur, Update-Release-Auswertung, lokale Datenhaltung, Lernfortschritt und PDF-Erzeugung. Mock-Tests ersetzen weder echte Anbieterzugriffe noch eine Prüfung durch Lehrkräfte. ESLint, TypeScript und der Produktionsbuild laufen erfolgreich; `npm audit` meldet nach Aktualisierung der betroffenen Abhängigkeiten null bekannte Advisories.

Für Mathematik Klasse 10 wurden zusätzliche Offline-Themen zu Potenzen/Zinseszins, Trigonometrie im rechtwinkligen Dreieck und mehrstufigen Zufallsexperimenten hinterlegt. Die Themen orientieren sich an den Mathematik-Kompetenzbereichen des [Bildungsplans Baden-Württemberg Sekundarstufe I, Niveau M](https://www.bildungsplaene-bw.de/,Lde/LS/BP2016BW/ALLG/SEK1/M.V2), insbesondere [Potenzen und Wachstum](https://www.bildungsplaene-bw.de/,Lde/BP2016BW_ALLG_SEK1_M.V2_IK_10_01_00), [Trigonometrie](https://www.bildungsplaene-bw.de/,Lde/BP2016BW_ALLG_SEK1_M.V2_IK_10_03_00) und [mehrstufige Zufallsexperimente](https://www.bildungsplaene-bw.de/,Lde/BP2016BW_ALLG_SEK1_M.V2_IK_10_05_00). Diese Ergänzung ist keine vollständige Abbildung des Bildungsplans oder des schulinternen Curriculums. Aufgaben und KI-Lösungen sollten vor einer benoteten oder schulischen Verwendung fachlich kontrolliert werden.

## KI, Dateien und Offline-Grenzen

- OpenAI-kompatible Endpunkte, Google Gemini, Anthropic und Ollama werden durch Vertragstests mit sicheren Mock-Schlüsseln und Beispielantworten geprüft. Es wurden keine echten API-Schlüssel verwendet; echte Netzwerkverbindungen und Kontingente sind nicht geprüft.
- Der Offline-Modus erstellt Aufgaben nur aus der lokalen Themen- und Vorlagenbasis. Freie Themen, fachliche Bewertung beliebiger Schülerantworten, Handschrift und Bildinterpretation sind keine Offline-KI-Funktionen. Die heuristische Korrektur ist ausdrücklich unsicher und ersetzt keine fachliche Bewertung.
- Text-PDFs werden mit PDF.js auf eingebetteten Text untersucht. Bilddateien und PDF-Seiten können an einen vom Nutzer gewählten multimodalen Anbieter gesendet werden. Eine separate lokale OCR-Engine ist nicht enthalten; Scans ohne API-Anbieter liefern daher keine erkannte Schrift.
- Der PDF-Export wird automatisiert auf PDF-Ausgabe und Seitenzahl geprüft. Import auf unterschiedlichen Android-Geräten sowie Darstellung verschiedener Scanqualitäten konnten nicht auf einem physischen Gerät geprüft werden.
- Schlüssel werden lokal mit AES-GCM verschlüsselt, der nicht exportierbare WebCrypto-Schlüssel liegt in IndexedDB. Das ist zusätzlicher Schutz im lokalen Speicher, aber kein Android-Hardware-Keystore und keine Ende-zu-Ende-Sicherheit gegen kompromittierte Geräte.

## Update-System

Die App fragt beim Start, beim Zurückkehren in den Vordergrund und anschließend alle sechs Stunden das neueste stabile Release aus `Baschar2010/ZENEX-study` ab. Neue Versionen werden in der App angezeigt. Android-Systemmeldungen werden nur verwendet, wenn der Nutzer die Berechtigung erteilt hat. Der Download öffnet nach Nutzeraktion die HTTPS-GitHub-Release-Datei; Android verlangt anschließend die Systemfreigabe für eine Installation. Die App installiert sich nicht selbst.

Die Release-Metadaten müssen eine passende APK-Datei und einen SHA-256-Digest enthalten; der Digest wird angezeigt und das Release-Ziel auf GitHub begrenzt. Der Browser-Download wird von der App nicht selbst heruntergeladen oder kryptografisch nachgerechnet. Installierte APKs benötigen für ein späteres Update dieselbe Android-Signatur. Für öffentliche Updates ist deshalb ein dauerhaft gesicherter Release-Keystore erforderlich; der Debug-Schlüssel ist nicht für einen belastbaren Updatekanal geeignet.

## Android-Prüfgrenze und Veröffentlichung

Die APK wird als Debug-Build erstellt und von Android Build Tools auf Paketkennung, Version, Signatur und Alignment geprüft. In der Build-Umgebung war kein verbundenes Android-Gerät und kein startbereiter Emulator vorhanden. Ein tatsächlicher Installations-, Start-, Benachrichtigungs- und Interaktionstest auf dem Smartphone ist daher nicht belegt.

Die automatischen Prüfungen und der APK-Build sind erfolgreich abgeschlossen. Version 1.1.0 ist als Debug-Testbuild im öffentlichen GitHub-Release verfügbar. Der Android-Debug-Zertifikat-Fingerabdruck stimmt mit dem APK aus v1.0.0 überein. Siehe Repository und Release-Link in der README. Ein echter Installations-/Starttest auf Smartphone oder Emulator bleibt offen.

## UI-Testbuild v1.2.0

Die mobile Navigation, Safe-Area-/Tastaturregeln und Android-Zurücknavigation wurden überarbeitet. Ergänzende Testgrenzen stehen in [ANDROID_UI_QA.md](ANDROID_UI_QA.md). Es erfolgte in dieser Umgebung keine Screenshot-, Emulator- oder Redmi-Installationprüfung. Der lokale v1.2.0-Build ist daher ein Testbuild und wurde nicht veröffentlicht.

## Konkrete v1.2.0-Prüfungen

- Vitest: 14 Testdateien, 81 Tests bestanden.
- ESLint (`npm run lint`): bestanden.
- TypeScript (`npm run typecheck`): bestanden.
- Produktions-Webbuild, Capacitor-Synchronisierung und Android `assembleDebug`: erfolgreich.
- APK-Metadaten: `de.baschar2010.zenexstudy`, Version `1.2.0`, Anzeigename `ZENEX study`.
- APK-Signatur (Debug-Zertifikat, v1/v2) und 4-Byte-Zip-Alignment: Build-Tools-Prüfung bestanden.
- Dateiprüfungen ersetzen keine Installation. Es war kein Emulator konfiguriert; ein Gerätetest und visuelle Screenshots fehlen.
