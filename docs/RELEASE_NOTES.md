# ZENEX study 1.1.0 (lokaler QA-Build, noch nicht veröffentlicht)

- Update-Prüfung für stabile GitHub-Releases beim Start, bei Rückkehr zur App und im Sechs-Stunden-Abstand; Update-Seite im Profil und optionale Android-Benachrichtigungen.
- Gemini API-Schlüssel werden im HTTP-Header statt in der URL übertragen.
- Korrektur von Schülerantworten mit Bild/PDF sendet die Bilddaten nun auch an einen konfigurierten multimodalen Anbieter; ohne Anbieter bleibt die Bewertung unsicher.
- Offline-Generatoren berücksichtigen die Klassenstufe stärker. Neue Mathematik-Vorlagen für Klasse 10: Potenzen/Zinseszins, Trigonometrie und Baumdiagramme.
- Provider-Vertrags- und Update-Tests ergänzt.
- Bekannte Grenzen: keine echte Provider-Anmeldung/API-Schlüssel im Test, keine integrierte Offline-OCR, kein Gerät/Emulator für einen Android-Starttest vorhanden. Details: [Qualitätsprüfung](QUALITY_ASSURANCE.md).

# ZENEX study 1.0.0

Erste Android-Vorschau der ZENEX-study-Lernplattform.

- Lernübersicht, Karteikarten, Quizze und Lernfortschritt
- Dokumente und PDF-Ansichten
- Lokale Datenspeicherung
- Android-App auf Basis von Capacitor 7

Dies ist eine Debug-APK zur Vorschau. Sie ist nicht mit einem dauerhaften Release-Schlüssel signiert.
