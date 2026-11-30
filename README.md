# Spiel-Info-Q11-2022
Repository zum Informatik Spiel

## HTML/JavaScript-Fassung

**[FLUCHT direkt im Browser spielen ↗](https://jonas-a11y.github.io/Spiel-Info-Q11-2022/)**

Die Browser-Fassung **„Flucht — Die letzte Nacht“** erzählt in acht spielbaren Kapiteln von einem zerfallenden Reaktor, radioaktiver Verseuchung und Noas Suche nach ihrer Schwester. Originalfiguren, Energieanzeige und Trommelanimation bleiben erhalten. Neue Schauplätze, schrittweise eingeführte Gegner, vier entwickelbare Waffen, stapelbare Werkstattmodule und freischaltbare Outfits ergänzen die Kampagne. Nach dem Finale folgt die Nachtwache: steigende Gegnerwellen mit Kaufpausen, Barrikaden, automatischen Geschützen, Wettergefahren und speicherbaren Wellenpausen. Die Kampagne speichert Ausrüstung und Missionsfortschritt und setzt später am letzten Kontrollpunkt fort. Im Spielstand-Archiv lassen sich alle Stände als Datei sichern, importieren oder mit Bestätigung und Rückgängig zurücksetzen. Ton ist beim ersten Start ausgeschaltet.

Im Repository-Verzeichnis `python3 browser/tools/serve.py` ausführen und anschließend http://localhost:8871/browser/ öffnen. Steuerung, Aufbau und Tests stehen in [browser/README.md](browser/README.md).

Über **Stellungsbau** im Startmenü lassen sich eigene Arenen mit Stegen, Deckungen, Kulissen und versetzten Bauplätzen erstellen. Eigene Einsätze enthalten bis zu zwölf Wellen mit Wetter, Startvorrat, Funktexten und Abschluss. Fünf bearbeitbare Vorlagen stehen bereit; bis zu 24 Arenen passen in die lokale Sammlung. Entwürfe lassen sich direkt testen und als `.flucht-arena.json` teilen. Probespiele lassen den Kampagnenstand und die reguläre Nachtwache unberührt.

### GitHub Pages

Die Browserfassung läuft vollständig als statische Website. Der Workflow [.github/workflows/pages.yml](.github/workflows/pages.yml) prüft das Spiel und veröffentlicht ausschließlich das erzeugte Website-Paket. Unter **Settings → Pages → Build and deployment → Source** ist dafür **GitHub Actions** vorgesehen. Nach Änderungen an der Browserfassung auf `main` wird die geprüfte Fassung unter **https://jonas-a11y.github.io/Spiel-Info-Q11-2022/** bereitgestellt.

Lokal erzeugt `python3 browser/tools/build_site.py` das Verzeichnis `dist/`. Es enthält Spiel, Editor, [Feldhandbuch](browser/guide.html) und [Spielstand-Archiv](browser/saves.html), ohne Python-Spiel, Tests oder Entwicklungswerkzeuge. Weitere Hinweise zur Veröffentlichung stehen in [browser/README.md](browser/README.md#veröffentlichen-mit-github-pages).

**Vor dem Umzug:** Im lokalen Startmenü „Spielstände verwalten“ öffnen und die Sicherungsdatei herunterladen. Auf der neuen Adresse dieselbe Datei im Archiv öffnen und nach Prüfung übernehmen. Browser speichern Fortschritt je Adresse; localhost und GitHub Pages teilen ihn nicht automatisch.

## Ausführen

Alle Requirements (siehe requirements.txt) herunterladen.
Diese Requirementsdatei sollte vollständig sein...hoffentlich...

```pip install -r requirements.txt```

Dies wird auf MacOS zu einer Fehlermeldung führen, da pywin32 dort nicht installierbar ist, dies spielt aber keine weitere Rolle, kann also ignoriert werden.

Zum Ausführen main.py starten.

Achtung, zur Zeit nur MacOS und Windows Unterstützung.

## Spielanleitung

A & D zum links und rechts laufen

Leertaste zum Hüpfen / Fortsetzten des Dialoges

Shift zum Ducken

Esc zum pausieren

Klicke auf eine Stelle am Display und der Spieler schießt dort hin

Automatisches Nachladen und Respawnen


## Anlegen neuer Levels

Zum Anlegen neuer Levels:
- Level1 kopieren
- Hintergrund-, Vordergrund- und collision Maps austauschen
- In main.py importieren
- In das Level-Array Einfügen
- In start_menu.py neues Levelelement zum anklicken erzeugen
- Bugs Fixen, weil ich safe was vergessen hab...

## Wer hat den Quatsch zu verantworten?

Dieses kleine Spielchen entstammt eines Projektes aus der Q11, wurde damals aber nie fertig gestellt...
Externe Assets siehe contributions.txt
