# Flucht — Die letzte Nacht

HTML/JavaScript-Fassung des ursprünglichen Spiels: acht Kampagnenkapitel, entwickelbare Waffen, stapelbare Ausrüstung, sieben kosmetische Outfits und ein freischaltbarer Endlosmodus mit Barrikaden und Geschützen. Lokal ohne Build-Schritt und ohne externe Dienste spielbar. Die Python-Fassung bleibt separat erhalten.

**[FLUCHT auf GitHub Pages spielen ↗](https://jonas-a11y.github.io/Spiel-Info-Q11-2022/)**

## Starten

Im Repository-Hauptverzeichnis:

~~~sh
python3 browser/tools/serve.py
~~~

Danach http://localhost:8871/browser/ öffnen. Zum Beenden im Terminal Ctrl+C drücken. Der kleine Server verwendet nur die Python-Standardbibliothek, bindet ausschließlich an diesen Rechner und nimmt die gleichzeitigen Modul- und Bildanfragen des Browsers auf. Die JavaScript-Module benötigen HTTP; direktes Öffnen per Doppelklick genügt nicht. Der Server liefert Dateien ohne Browsercache aus; nach Codeänderungen genügt Neuladen.

## Veröffentlichen mit GitHub Pages

Das Spiel benötigt im Betrieb nur einen statischen Webserver. Alle Bilder, Sounds, Module und Vorlagen liegen im Paket; ein Backend, Konten oder externe Laufzeitdienste sind nicht erforderlich. Die relativen Pfade funktionieren auch unter dem Projektpfad `/Spiel-Info-Q11-2022/`.

1. Browserfassung und `.github/workflows/pages.yml` nach Prüfung committen und auf `main` pushen.
2. Im Repository unter **Settings → Pages → Build and deployment → Source** **GitHub Actions** auswählen. Eine bisherige Branch-Quelle dadurch ersetzen.
3. Unter **Actions → Verify and publish game → Run workflow** den Lauf auf `main` starten. Spätere Änderungen an der Browserfassung auf `main` veröffentlichen automatisch, sobald die Tests bestehen. Pull Requests führen nur die Prüfung durch.
4. Die Bereitstellung unter **https://jonas-a11y.github.io/Spiel-Info-Q11-2022/** prüfen. Spiel und Editor liegen dort direkt im Projektverzeichnis, ohne zusätzliches `/browser/`.

Das Repository ist öffentlich; auch die Pages-Website ist öffentlich erreichbar. Das lokale Paket lässt sich unabhängig davon erzeugen:

~~~sh
node --test browser/tests/*.test.mjs
python3 browser/tools/build_site.py
python3 -m http.server 8872 --bind 127.0.0.1 --directory dist
~~~

Dann http://localhost:8872/ öffnen. Das Packskript ersetzt das erzeugte `dist/` vollständig; eigene Dateien dort nicht ablegen. Es nimmt nur die vier HTML-Seiten, Styles, JavaScript-Module, Arena-Vorlagen, Bilder, Tondateien und Originalquellenhinweise mit. JavaScript- und Stylesheet-Adressen erhalten eine gemeinsame Inhaltskennung, damit der Browser nach einer Veröffentlichung die zusammengehörenden Dateien lädt. `dist/` wird nicht eingecheckt. GitHub Actions lädt genau dieses Verzeichnis als Pages-Artefakt hoch. Die ursprüngliche Python-Fassung bleibt im Repository erhalten und gehört nicht zum Website-Paket.

## Spielstand sichern und auf die Website mitnehmen

Im Startmenü **Spielstände verwalten** wählen oder lokal http://localhost:8871/browser/saves.html öffnen. Das Archiv erstellt eine `.flucht-save.json` mit dem laufenden Kampagnenstand, abgeschlossenen Kapiteln, Wellenrekord, ausgewähltem Outfit, letzter Nachtwache-Werkstattpause einschließlich Käufen, bis zu 24 Arenen und aktuellem Bauplan.

**Kampagne fortsetzen** lädt den letzten Kontrollpunkt mit voller Gesundheit und Munition. Ausrüstung, Modulstapel, Münzen, Gegner-Lebenspunkte, Verstärkungen, verbrauchte Fundstücke, Stations- und Gerätefortschritt, Escort-Position, Hüllenbruch und Funkjournal bleiben erhalten. Laufende Projektile und Angriffe entfallen; Gegner starten wieder an ihren definierten Positionen. Autosaves erfolgen beim Kapitelstart, an Stationen, bei Werkstattänderungen, Pause, Niederlage, Kapitelabschluss und Verlassen des Tabs. Ein gespeichertes Kapitelende kann mit derselben Ausrüstung ins nächste Kapitel wechseln. Ein Neustart über die Kapitelauswahl braucht eine Bestätigung, wenn ein Kampagnenstand existiert.

Auf der Zieladresse dieselbe Datei öffnen, die Vorschau prüfen und **Sicherung übernehmen** wählen. Erst dieser Knopf ersetzt die dortigen Daten. Abbrechen verändert nichts. **Letzte Änderung rückgängig machen** stellt den vorherigen Stand wieder her, solange die Archivseite geöffnet bleibt. Bestehende Daten werden nicht zusammengeführt; beide Stände bei Bedarf vorher als Datei sichern. Format 2 enthält die Kampagne; tatsächlich veröffentlichte Sicherungen im Format 1 bleiben importierbar. Dateigröße und Inhalte werden vor dem Import geprüft. Bei einem Schreibfehler versucht das Archiv, den bisherigen Stand vollständig wiederherzustellen, und meldet das Ergebnis.

**Alle Stände zurücksetzen** entfernt nach Bestätigung beide Läufe, Kapitelabschlüsse (auch alte Speicherschlüssel), Rekord, Outfits, Sammlung und Bauplan. Vorher kann eine Sicherung heruntergeladen werden. Import, Reset und Rückgängig setzen eine lokale Revision; andere geöffnete Spiel-, Editor- und Archivtabs laden neu. Dadurch können alte Laufzustände und veraltete Rückgängig-Daten die Änderung nicht überschreiben.

Die Datei wird nicht hochgeladen. Toneinstellung und fremde Browserdaten bleiben unberührt. Localhost, `127.0.0.1`, andere Ports und GitHub Pages können getrennte Speicher haben. Reguläre Nachtwachen setzen an der letzten gespeicherten Kaufpause fort. Arena-Probespiele werden nicht fortgesetzt gespeichert. Einzelne Arenen teilst du weiterhin über den Stellungsbau, ohne deinen Spielfortschritt weiterzugeben. Dessen Ansichten **Bauen / Wellen / Geschichte / Teilen** trennen Geometrie, Einsatzplan, Erzählung und Dateiverwaltung; Rückgängig und Probespiel sind überall erreichbar.

Das [Feldhandbuch](guide.html) erklärt den Einstieg, Tasten, Werkstatt, Nachtwache und Stellungsbau direkt auf der Website und führt die Quellenhinweise auf.

## Eigene Arenen bauen und teilen

Im Startmenü **Editor öffnen** wählen oder http://localhost:8871/browser/editor.html öffnen. Der Editor steht auch vor dem Kampagnenfinale zur Verfügung. Die Ansichten **Bauen / Wellen / Geschichte / Teilen** führen zu Bauplan, Einsatzplan, Erzählung und Sammlung.

- Bis zu 32 Stege und Deckungen setzen, ziehen, in der Breite ändern oder löschen. Die Vorschau zeigt zulässige Positionen grün, gesperrte rot. Stege lassen Sprünge von unten zu; feste Deckungen blockieren auch Geschosse.
- Zwei Barrikaden- und zwei Geschützplätze auf andere freie Standflächen versetzen. Geschützplätze auf eigenen Plattformen reisen beim Verschieben mit. Boden, Startpunkt, gegnerische Zugänge und drei Funkplattformen bleiben fest.
- Nordkai, Trockendock oder Wellenbrecher als Hintergrund mit passender Musik auswählen. Bis zu 40 **Kulissenobjekte** ergänzen: Hafenlaternen, Versorgungskisten, Funkantennen, Strahlenwarnungen, Signalbojen und Pflanzkisten. Sie gestalten den Ort, ohne Wege oder Schüsse zu blockieren. Laternen, Antennen und Bojen leuchten im Spiel sanft.
- Pfeiltasten bewegen die Auswahl im 20-Pixel-Raster. Mit aktivem Bauwerkzeug bewegen sie die Vorschau; Enter setzt das Element. Mit Auswahlwerkzeug löscht Entf. Strg/⌘ Z macht Änderungen rückgängig, mit Umschalt werden sie wiederhergestellt. Alternativ lassen sich Elemente über Auswahl und Zahlenfelder bearbeiten. Auch Import, Leeren und Wellenänderungen sind rückgängig möglich.

### Eigene Einsätze und Geschichte

Im **Einsatzplan** zwischen einer fortlaufenden Nachtwache und einem eigenen Einsatz mit **1–12 Wellen** wählen. Einführung und Abschluss können jeweils 360 Zeichen enthalten, jeder Funkspruch vor einer Welle 180. Der Startvorrat liegt zwischen **12 und 120 Münzen**.

Jede Welle hat eine Formation, 4–40 Gegner einschließlich eines möglichen Bosses, fünf Stärkestufen und ein gewähltes Wetter. Sieben Formationen reichen vom Ansturm über Luftangriff und Störkonvoi bis zu Leitwächter und Bastion. Ruhige See, kontaminierte Flut und Gewitterfront verändern die Wege. Der Editor zeigt Gegnerarten, Anzahl und Basiswerte; die Werkstatt zeigt dieselbe Aufklärung vor dem Start. Wellen lassen sich duplizieren, umsortieren und entfernen. Funkaufträge wechseln nach der Wellenposition zwischen Relaisabstimmung, Datenbergung und Sendefenster; die Vorschau nennt den jeweiligen Auftrag und seine Belohnung.

In einem eigenen endlichen Einsatz stehen alle Baupläne und Forschungen bereit. Münzpreise, Kernkosten, Baustufen und Stapelgrenzen gelten weiter. Leitwächter- und Bastionwellen geben je einen Baukern; platziere sie vor dem Finale, wenn danach noch Geschützentwicklungen möglich sein sollen. Zusätzliche Risikoverträge verändern eigene Wellen nicht. Pro Welle kann der Funkauftrag freiwillig oder für den Abschluss nötig sein. Bei einem Pflichtziel müssen Gegner besiegt und das Boot verbunden sein; nach dem Kampf führt der Wegweiser zum offenen Auftrag. Nach der letzten Welle folgt dein Abschluss mit Zeit, überstandenen Wellen und geretteten Booten. Erneutes Spielen beginnt wieder mit dem eingestellten Vorrat.

Fünf bearbeitbare Beispiele liegen in `browser/arenas/`:

| Vorlage | Ablauf und Gestaltung |
| --- | --- |
| **Der letzte Anleger** | Drei Wellen am Trockendock: erste Fähre, Störkonvoi in der Flut, Bastion im Gewitter. 60 Startmünzen. |
| **Funkschatten** | Vier Wellen für die verlorene Südroute. Hohe Geschützplätze, Drohnen, Panzerkolonne und radioaktiver Staub. 100 Startmünzen. |
| **Die Morgenlinie** | Sechs erforderliche Bootsrettungen durch eine Nacht. 48 Startmünzen, zwei frühe Leitwächter mit Baukernen, steigende Stärke und Bastionfinale. Asymmetrische Geschützplätze und Wetterschutz. |
| **Kreuzfeuer am Dock** | Fortlaufende Nachtwache mit Deckungen und Bodenkampf. |
| **Die Signalbrücke** | Fortlaufende Nachtwache mit hohen Geschützplätzen. |

### Sichern und weitergeben

Gültige Änderungen sichern automatisch den **aktuellen Entwurf** in diesem Browser. Unter **Meine Arenen** zusätzlich bis zu **24 benannte Entwürfe** speichern, öffnen, gezielt überschreiben oder als weitere Kopie ablegen. Eine kleine Vorschau zeigt den ausgewählten Eintrag. Entfernen lässt sich unmittelbar wiederherstellen. Ändert ein zweiter Tab denselben gespeicherten Eintrag, wird ein veralteter Stand nicht darübergeschrieben; sichere ihn als Kopie oder öffne den neueren Stand. Import, Vorlagen, Leeren und Rückgängig lösen die Zuordnung zum geöffneten Sammlungseintrag, sodass anschließendes Sichern einen neuen Eintrag anlegt.

**Arenadatei speichern** exportiert eine `.flucht-arena.json` mit Geometrie, Kulissen, Geschichte und Wellen. Die Datei weitergeben; Empfänger wählen **Arenadatei öffnen** und **Probespiel starten**. Dafür benötigen sie ebenfalls diese Browserfassung. Teilen erfolgt per Datei, ohne Konto oder öffentliche Galerie. Sammlung und Entwurf gehören zu diesem Browser und dieser lokalen Adresse; eine exportierte Datei ist die Sicherung außerhalb davon.

Probespiele verändern keine Kampagnenfortschritte, Skins, Rekorde oder gespeicherten Nachtwachen. Der Testlauf selbst wird nicht fortgesetzt gespeichert. Über **Editor** in der Kopfzeile kehrt man zum Entwurf zurück.

Dateien werden auf Formatversion, Größe (maximal 32 KB), erlaubte Geometrie, Überlappungen, freie Funkbereiche und gestützte Bauplätze geprüft. **Version 1 wird eingelesen, Version 2 exportiert.** Es werden nur bekannte Datenfelder übernommen, kein Code und keine externen Assets. Die Prüfung garantiert keine perfekte Route oder Balance; Sprungwege und Schusslinien sollten im Probespiel geprüft werden.

## Kampagne

Seit einem Beben zerfällt Reaktorblock 7. Noa folgt der Stimme ihrer verschwundenen Schwester Mira durch die Sperrzone. Der Wiederholer ECHO führt sie über Schutzräume und das Notfallarchiv bis zur Küste. Überspringbare Intros, Funksprüche, Fundstücke und animierte Abschlüsse verbinden die Kapitel.

| Kapitel | Schauplatz und Aufgabe | Neue Herausforderung |
| --- | --- | --- |
| 01 · Die letzte Frequenz | Fabrikhof verbinden, Uplink verteidigen, Energiezelle zum Sendemast bringen und Osttor öffnen. | Schießen, Nachladen, Ausweichen; Soldaten, Geschütze, Drohnen und Torwächter |
| 02 · Jenseits der Mauer | Über Hausruinen und Dachrelais zum Baumhaus. Miras Schal offenbart, dass ECHO einer alten Aufzeichnung folgt. | Vertikale Wege, Plattformabstieg und längere Uplink-Verteidigung |
| 03 · Der letzte Güterzug | Stellwerk einschalten, Zelle vom Wagendach holen und Miras Archivwagen zur Tunnelweiche eskortieren. Er wartet, wenn Noa zu weit entfernt ist. Oben liegt eine optionale Werkzeugkiste. | Läufer kündigen ihren Ansturm mit einem roten Licht an |
| 04 · Die Flutkammern | Notbeleuchtung und Entwässerung versorgen, Aufzug nutzen und Druckschleuse öffnen. Im optionalen Schutzraum warten Ila und zwei Kinder. | Schildträger, Scout-Drohnen, kontaminierte Bereiche und Handräder |
| 05 · Der gläserne Garten | Drei Filter von Hand reparieren; jeder schaltet ein anderes Staubfeld ab. Der obere Weg führt zum Saatgutarchiv. Mira plant bereits das Leben nach der Flucht. | Säurespucker feuern über Deckung; Treffer erhöhen die Kontamination |
| 06 · Unterstrom | Pumpen, Filterversorgung und Laborschleuse öffnen. Miras Schichtprotokoll liegt auf dem oberen Weg. Archivdownload verteidigen und über die Wartungsstege vor dem angekündigten Hüllenbruch fliehen. | Dampf, Strahlung, Aufzüge und die Flucht nach dem Reaktorbruch |
| 07 · Gegen die Flut | Flutwarnung aktivieren, Sperrwerk versorgen und das Entlastungsventil öffnen. Der Seenotkanal bringt erstmals eine echte Antwort: Mira ist an Bord der Nordstern. | Belagerungsgeschütze markieren ihre Einschläge; Granaten explodieren auch an Gelände |
| 08 · Morgenrot | Hafenbrücke mit der Winde absenken, Notstrom versorgen und zum Leuchtfeuer steigen. Suchstrahl einschalten und mit E im grünen Nordstern-Sektor 2,5 Sekunden halten. | Das Rettungsboot finden; der Schluss berücksichtigt Schutzraum und Schichtprotokoll |

Alle Kapitel sind direkt anwählbar und gehen über den Abschlussknopf ineinander über. Ein Randpfeil und das HUD führen zum nächsten Ziel, einschließlich fehlender Energiezellen. Bis zu 40 empfangene Funksprüche und Fundstückreaktionen stehen im Pausenjournal, die neuesten zuerst.

Stationen heilen beim ersten Verbinden, füllen Magazin und Schutzplatten, reinigen den Anzug und setzen einen Kontrollpunkt. E an einer bereits verbundenen Station dekontaminiert erneut, ohne Gesundheit oder Munition nachzufüllen. Bei Tod bleiben Missionsfortschritt, besiegte Gegner, Münzen und Ausrüstung dieses Kampagnenlaufs erhalten.

## Werkstatt und Waffen

Werkstätten öffnen mit E und pausieren die Simulation. Münzen stammen von Wegen, besiegten Gegnern, Vorratskisten und Wellenbelohnungen. Käufe gelten für den laufenden Durchgang. Drei Modulangebote gehören zu jeder Werkstatt; erneutes Öffnen füllt gekaufte Angebote nicht auf. **Neue Module** wechselt das Angebot: zunächst 2 Münzen, danach pro Wechsel eine mehr. Heilung kostet **3 Münzen für bis zu 4 Lebenspunkte**.

| Waffe | Grundverhalten | Entwicklung auf Stufe III |
| --- | --- | --- |
| Revolver · Taste 1 | 4 Schüsse, präzise, 1,2 s Nachladen | **Echos Antwort**: durchschlägt ein zusätzliches Ziel |
| Schrotwerfer · Taste 2 | 2 Schüsse, je 4 Splitter, kurze Reichweite, 1,5 s Nachladen | **Sturmbrecher**: 6 Splitter pro Schuss |
| Impulskarabiner · Taste 3 | 8 Ladungen, schnelle Salven, 1,65 s Nachladen | **Nordlicht**: 12 Ladungen |
| Lichtbogenwerfer · Taste 4 | 3 Ladungen, 1,8 s Nachladen; ein Treffer springt auf zwei weitere Ziele über | **Gewitterherz**: vier weitere Ziele |

Jede Waffenstufe erhöht den Basisschaden um 45 Prozentpunkte. Der Revolver startet auf Stufe I; seine Aufwertungen kosten 13 und 19 Münzen. Der Schrotwerfer kostet 9 / 15 / 21, der Karabiner 12 / 18 / 24 Münzen für Erwerb und die beiden Aufwertungen. Der Lichtbogenwerfer kostet 14 / 20 / 26 Münzen. Seine Entladung springt höchstens 170 Pixel weit; jedes weitere Ziel erhält 70 % des ersten Projektilschadens, einmal pro Schuss. Gelände und frontale Schilde unterbrechen die Kette. Die Werkstatt zeigt aktuelle Werte und die nächste Stufe. Ein Waffenwechsel beginnt stets mit einem leeren Magazin und vollständigem Nachladen. X schaltet durch die eigenen Waffen.

| Modul | Wirkung je Stapel | Stapelmaximum | Erster Preis |
| --- | --- | ---: | ---: |
| Wolframkern | +20 % Projektilschaden für Noas Waffen | 10 | 5 |
| Schnelllader | −12 % Nachladezeit | 4 | 4 |
| Keramikfilter | −15 % neue Kontamination | 4 | 4 |
| Anzugpolster | +2 maximale und aktuelle Lebenspunkte | 5 | 5 |
| Schutzplatte | +1 Schutzpunkt; Stationen und Wellenpausen füllen ihn auf | 4 | 5 |
| Bergungsmagnet | +35 Pixel Reichweite beim Anziehen von Münzen | 4 | 3 |

Jeder vorhandene Stapel verteuert den nächsten um 2 Münzen. Wirkungen addieren sich innerhalb eines Moduls. Die originale Batterie zeigt den Lebensanteil; daneben stehen aktuelle/maximale Lebenspunkte und verbleibender Schutz. Alle Kampagnenhauptwege bleiben ohne Käufe spielbar.

## Nachtwache und Bauen

Nach Kapitel 8 wird die **Nachtwache** freigeschaltet. Der Abschlussknopf übernimmt die Kampagnenausrüstung samt Münzen; ein neuer Lauf aus dem Menü startet mit Revolver und 12 Münzen. Noa und Mira halten auf einer Inselstation den Sender für weitere Rettungsboote offen. Miras Ankunftsdialog greift die Schutzraumrettung und das Schichtprotokoll auf. Ein frischer Menülauf übernimmt diese Erinnerungen aus dem gespeicherten Kampagnenfinale; ein unmittelbarer Neustart nach einer Niederlage behält sie ebenfalls. Nachtwache-Sicherungen bewahren beide Entscheidungen und das Funkjournal.

Alle fünf Wellen verlegt die Nordstern die mobilen Bauten zur nächsten von drei handgebauten Stellungen. Die Werkstatt kündigt den Wechsel an; ihre Taktiktafel zeigt schon das nächste Gelände. Ausbau, Beschädigungen und Forschung bleiben erhalten. Die Relais und vier Bauplätze liegen in allen Stellungen an denselben Koordinaten.

| Stellung | Erste Wellen | Gelände |
| --- | --- | --- |
| Nordkai | 1–5 | Offene Schusslinien und die drei vertrauten Funkplattformen |
| Trockendock | 6–10 | Feste Wartungsdächer decken den Boden; Außenstege öffnen höhere Flanken. Im Hintergrund liegt ein Schiff zur Reparatur. |
| Wellenbrecher | 11–15 | Höhere Außenstege, zwei Deckungen und ein zusätzlicher Mittelsteg. Der beschädigte Reaktor liegt auf der fernen Küste. |

Ab Welle 16 wiederholt sich diese Rotation. Feste Dächer blockieren auch eigene Schüsse. Du kannst seitlich herunterlaufen; **S** lässt dich nur durch die dünnen Plattformen fallen.

Jede Stellung besitzt eine eigene 40-sekündige Stereo-Musikschleife: ein ruhiger Puls am Nordkai, metallische Zwischenschläge im Trockendock und ein helleres Motiv am Wellenbrecher. Sie teilen Harmonie und Tempo. Innerhalb einer Stellung läuft die Musik weiter; beim Verlegen beginnt das neue Stück leise. Die bestehende Toneinstellung gilt auch dafür.

Die Werkstatt zeigt die nächste Welle mit Gegnerzahl und einem Taktikhinweis. Die aufklappbare **Gegneraufklärung** nennt jeden ankommenden Typ mit seiner Anzahl und erklärt die Gegenmaßnahmen. Sie zählt auch Unterstützungseinheiten, Brecher und die abschließende Belagerungsmaschine. Fünf Angriffstypen wechseln sich ab; später ergänzen Störkonvois den Ablauf:

| Wellentyp | Herausforderung |
| --- | --- |
| Ansturm | Viele Läufer, deren Tempo mit der Wellennummer steigt |
| Luftangriff | Drohnen und Scouts greifen von oben an |
| Panzerkolonne | Schildträger und Mörser; Railgeschütze durchschlagen frontale Schilde |
| Ascheregen | Nach 8 Sekunden wird der Boden radioaktiv; die oberen Plattformen bleiben sauber |
| Belagerung | Jede fünfte Welle endet mit einer gepanzerten Belagerungsmaschine und bringt einen Baukern |
| Störkonvoi | In Welle 28, 38, 48 … ersetzt ein Verband aus Störern, Schweißern und Brechern die Panzerkolonne; der Bossrhythmus bleibt bestehen. |

Gegnerzahl, Lebenspunkte und Angriffstempo steigen, während Spawnabstände sinken. Ab Welle 3 erscheinen markierte Eliteeinheiten mit mehr Leben und schnelleren Angriffen; sie hinterlassen zwei Münzen. Spawns werden 1,2 Sekunden vorher markiert. Es gibt höchstens **18 gleichzeitig lebende Gegner** und bis zu **66 Gegner pro Welle**. Die Lebenspunkte skalieren darüber hinaus weiter mit einem quadratischen Anteil, ab Welle 11 nochmals stärker. Ab Welle 16 richten gegnerische Angriffe doppelten Schaden an, ab Welle 31 dreifachen; alle weiteren 15 Wellen steigt diese Alarmstufe erneut. Strahlung bleibt davon unabhängig. Dauert eine Welle länger als **35 Sekunden**, verkürzt die Signalüberlastung die Angriffspausen der Gegner. Die Vorwarnung ihrer Schüsse bleibt erhalten.

Ab Welle **6** reparieren Schweißerdrohnen nach einer sichtbaren Vorbereitung beschädigte Maschinen. Ab Welle **8** können violette Störer Geschütze in ihrer Nähe für drei Sekunden abschalten. Ab Welle **11** verlassen Sucherdrohnen ihre Anflugposition und verfolgen Noa mit angekündigten Dreifachsalven. Luftabwehr-Priorität und ein gut platzierter EMP helfen gegen diese Einheiten.

Ab Welle **18** rollen **Brecher** auf die nächste Barrikade zu. Ohne Barrikade verfolgen sie Noa am Boden. Sie bleiben zum Zünden stehen und markieren ihren Explosionsradius 1,4 Sekunden vorher. Die Ladung verursacht achtmal ihre Alarmstufe an Mauern und zweimal ihre Alarmstufe an Noa. Zerstören verhindert die Explosion, EMP unterbricht die Zündung. Eine Selbstzerstörung hinterlässt keine Münze.

Der **Leitwächter** wechselt zwischen Fächersalven, markiertem Sperrfeuer und einer Bodenwelle. Seine geschlossene Panzerung reduziert gewöhnliche Treffer um 60 %. Nach jedem Angriff öffnet sich der Kern für 2,2 Sekunden; EMP öffnet ihn ebenfalls, Railgeschütze durchschlagen die Panzerung. Bei halben Lebenspunkten werden die Salven breiter und die Pausen kürzer. Über die Bodenwelle kann Noa springen; Barrikaden fangen sie ab.

In Welle **25, 35, 45 …** übernimmt die **Bastion** die Belagerung. Sie visiert einen Bauplatz für 2,4 Sekunden und öffnet dabei ihren Kern. Verursache während dieser Warnung 3,5 % ihrer maximalen Lebenspunkte an Schaden, mindestens 3, um den Angriff abzubrechen; der grüne Balken zeigt den Fortschritt. EMP unterbricht ebenfalls. Ohne Unterbrechung fällt das markierte Geschütz für vier Sekunden aus, oder die Barrikade nimmt 6 × Alarmstufe Schaden. Sie durchläuft die noch vorhandenen Bauten, beginnend mit der höchsten Baustufe und bei Gleichstand mit einem Geschütz. Ohne Bauten verwendet sie ausweichbares Sperrfeuer. Weitere Angriffe sind Fächersalven und Bodenwellen. Die nächste Welle hebt verbleibende Turmsperren auf. Steht eine aktive Belagerungsmaschine außerhalb des Bildes, führt der beschriftete Randpfeil zu ihr.

### Einsatzplan und Wetter

Der aufklappbare **Einsatzplan** in der Werkstatt zeigt die nächste Umweltbedingung und lässt ab Welle 4 ein freiwilliges Risiko wählen. Die Wahl gilt nur für eine Welle und fällt danach auf **Sicherer Kanal** zurück. Prämien werden erst beim Überstehen der Welle gezahlt, unabhängig vom optionalen Funkauftrag.

| Einsatz | Bedingung | Zusätzliche Münzen |
| --- | --- | --- |
| Sicherer Kanal | Reguläre Welle, alle Systeme verfügbar | Keine |
| Lockruf | +25 % Basisleben der Gegner, 20 % kürzere Anflugpausen, Überlastung schon nach 25 s | 8 + Wellennummer |
| Dunkelfunk | EMP-Energie abgegeben: keine EMP-Ladung in dieser Welle | 6 + ⌊Wellennummer / 2⌋ |

Ein gewählter Risikoeinsatz steht mit Einschränkung und Prämie auch in der Wellenvorschau. Gegen die Bastion bleibt im Dunkelfunk das Unterbrechen durch Treffer möglich; die Hinweise im Gefecht berücksichtigen, ob noch EMP-Ladungen verfügbar sind.

Ab Welle 6 wechseln ruhige See, **kontaminierte Flut** und **Gewitterfront**. Belagerung und Ascheregen erhalten keine zusätzliche Wettergefahr.

- Die Flut kündigt sich nach sechs Sekunden an. Nach 2,5 Sekunden Vorwarnung überschwemmt sie für sechs Sekunden einen 420 Pixel breiten Zugang. Dabei steigt die Kontamination mit 20 Punkten pro Sekunde, durch Filter verringert. Mitte und obere Plattformen bleiben trocken. Alle 18 Sekunden wechselt die betroffene Seite.
- Blitze markieren eine feste Position 1,8 Sekunden vorher. Die Säule endet an der ersten Plattform: darunter ist Deckung. Ein Einschlag kostet Noa einen Lebens- oder Schutzpunkt und Maschinen ein Viertel ihres maximalen Lebens. Die erste Warnung kommt nach sechs Sekunden, später alle 7–11 Sekunden je nach Wellennummer. Der Einschlag trifft einmal; er verfolgt Noa nach der Markierung nicht weiter.

**V oder Rechtsklick** markiert das Ziel am Fadenkreuz für sechs Sekunden. Alle Geschütze bevorzugen es, soweit es in ihrer Reichweite und Schusslinie liegt. Erneutes Markieren desselben Ziels oder ein Klick ins Leere löscht die Marke. Danach gilt wieder die am Turm eingestellte Priorität.

### Funkaufträge und EMP

Jede Welle bietet einen **optionalen grünen Funkauftrag**. Die ersten 15 führen von einzelnen Notrufen zu einer zweiten Funkstation. Wellen 16–30 erzählen von Wassertransporten, einer Schule, neuen Küstenverbindungen und der Ablösung am Morgen. In Wellen 31–45 erkunden Menschen wieder die Buchten, erreichen das Notkühlsystem am Reaktor und bauen ein unabhängiges Funknetz. Danach halten weitere Konvois die Route lebendig; zusätzliche Funksprüche begleiten Welle 50, 60, 75 und 100. Auftragserfolg geleitet ein Boot zur Insel und bringt beim Wellenabschluss **6 + ⌊Welle / 3⌋ Münzen**. Der Kampf läuft währenddessen weiter. Sind die Gegner zuerst besiegt, endet die Welle auch ohne abgeschlossenen Auftrag.

| Auftrag | Interaktion |
| --- | --- |
| Relais abstimmen | Auf der markierten Seitenplattform insgesamt 2,5 Sekunden E halten; Teilfortschritt bleibt erhalten |
| Doppelrelais ab Welle 16 | Beide Seitenplattformen nacheinander verbinden, jeweils 2,5 Sekunden E halten. Nach der ersten Verbindung wechselt die Zielmarkierung. Erst beide zusammen retten das Boot; die Prämie steigt um 4 Münzen. |
| Datenkapseln bergen | Drei Kapseln durch Berührung sammeln; eine am Boden, je eine auf den Seitenplattformen |
| Sendefenster halten | Am mittleren oberen Sender 8 Sekunden E halten; beim Unterbrechen sinkt der Fortschritt langsam |

**C** oder der EMP-Knopf entfernt nahe feindliche Geschosse und legt Maschinen für zwei Sekunden still. Der Impuls unterbricht Anstürme und Störsender, öffnet Schilde und den Leitwächterkern, richtet aber keinen direkten Schaden an. Jede Welle startet mit einer Ladung, Forschung erweitert Reichweite, Dauer und Ladungszahl. Zwischen zwei Impulsen liegt eine Sekunde Sperre.

Die Werkstatt zeigt Wellenzeit, den gesamten Münzertrag einschließlich Beute und Prämien, Auftragsergebnis und angekommene Boote. Feldreparaturen werden aus dem Vorrat bezahlt und nicht vom angezeigten Ertrag abgezogen. Vorrat und Startknopf bleiben auch beim Scrollen durch Ausrüstung, Verteidigung und Forschung sichtbar. Funksprüche aus der Inselstation erzählen die Geschichte zwischen den Kämpfen weiter. Neue Meilensteine und erfolgreiche Rettungsantworten klappen in der nächsten Werkstattpause automatisch auf; während deiner Käufe bleibt deine Auswahl zum Ein- oder Ausklappen erhalten. Das Meer, Suchlicht und ankommende Boote sind im Hintergrund animiert. Nach 3, 8 und 15 geretteten Booten entstehen beleuchtete Unterkünfte am Hafen; später bewegen sich dort Bewohner. Ab 20 Booten leuchtet ein weiterer Sender. Ab Welle 11 hellt der Morgen den Himmel langsam auf.

Sind alle Gegner besiegt, werden übrige Münzen eingesammelt. Die Grundbelohnung beträgt 6 + 2 × Wellennummer Münzen. Dazu kommen 2 Lebenspunkte, aufgefüllte Schutzplatten und ein gereinigter Anzug. Forschung kann diese Versorgung verbessern. In der Kaufpause wartet die nächste Welle auf den Startknopf; Ausrüstung, Verteidigung und Forschung haben eigene Werkstattbereiche.

Die **Taktiktafel** zeigt alle vier Bauplätze und die Reichweite des ausgewählten Geschützes. Beschädigte Barrikaden zeigen ihre verbleibende Haltbarkeit; durchbrochene Zugänge sind markiert. Ein Klick wählt die Ausbaukarte mit den Werten der nächsten Baustufe und der möglichen Spezialisierungen. Pro Turm lässt sich kostenlos die Zielpriorität auf nächstes Ziel, schwere Gegner, Luftabwehr oder **Störer & Schweißer** stellen. Ohne passenden Gegner in Reichweite und Schusslinie gilt wieder die Entfernung. Eine manuelle V-Markierung hat Vorrang. Vier Bauplätze lassen sich in diesen Pausen ausbauen:

- **West-/Ostzugang:** Barrikaden kosten 5 / 9 / 13 / 17 / 21 Münzen für die fünf Baustufen und halten 10 / 14 / 18 / 22 / 26 Schadenspunkte aus. Sie blocken gegnerische Schüsse und halten Läufer auf, bis diese sie durchbrechen. Noa kann darüber springen und durch die Schießscharten feuern. Eine vollständige Reparatur in der Werkstatt kostet 3 Münzen. Im Gefecht stellt **E halten** neben der beschädigten oder zerstörten Barrikade nach 1,2 Sekunden bis zu 6 Haltbarkeit für 3 Münzen wieder her. Vor einer weiteren Zahlung muss E losgelassen werden; Noa darf dabei nicht im Mauerkörper stehen.
- **West-/Ostplattform:** Automatische Geschütze kosten 10 / 14 / 18 / 22 / 26 Münzen. Sie zielen auf sichtbare Gegner in Reichweite. Baustufen erhöhen Schaden und Feuerrate. Sie verwenden eigene Werte und profitieren von Geschützforschung, nicht von Noas Waffenmodulen.

Ab **Geschützstufe 2** kostet eine Spezialisierung oder ein späterer Umbau **8 Münzen**. Die Auswahl bleibt beim weiteren Ausbau erhalten. Nach Welle 5 und 10 werden in diesem Lauf zusätzliche Baupläne geborgen und in der Werkstatt angekündigt:

| Spezialisierung | Wirkung gegenüber dem normalen Geschütz |
| --- | --- |
| Salventurm | 45 % kürzere Schusspause, 30 % weniger Schaden pro Treffer |
| Railgeschütz | 2,2-facher Schaden, 65 % längere Schusspause, +180 Reichweite; durchschlägt bis zu drei Gegner und frontale Schilde; Kryobruch verursacht +50 % Schaden am verlangsamten Ziel und verbraucht dessen Frost |
| Kryoturm | 35 % weniger Schaden, +40 Reichweite; Treffer bremsen Bewegung und Angriffe für 1,8 Sekunden um 45 % |
| Abfangturm · Bauplan nach Welle 5 | Fängt ein sichtbares feindliches Geschoss pro Aktivierung ab, bevorzugt nahe Noa. 15 % längere Pause, −130 Reichweite. Verursacht keinen Gegnerschaden; Bodenwellen bleiben gefährlich. |
| Induktionsturm · Bauplan nach Welle 10 | +10 % direkter Schaden, 25 % längere Pause, −50 Reichweite. Eine Entladung springt auf ein zusätzliches Ziel innerhalb von 170 Pixeln über und verursacht dort 70 % Schaden. Deckung und frontale Schilde stoppen die Kette. |

Nach jeder überstandenen Belagerung erhältst du **einen Baukern**. Spezialisierte Geschütze und Barrikaden ab Baustufe 3 besitzen drei zusätzliche Kernstufen. Diese kosten jeweils einen Baukern und **18 / 28 / 38 Münzen**. Du teilst denselben Vorrat zwischen Feuerkraft und Mauerschutz auf. Ein späterer Geschützumbau behält die Kernstufe und passt ihre Wirkung an die neue Spezialisierung an; Barrikaden behalten ihre Stoßdämpfer bei Reparatur und Wiederaufbau.

| Kernentwicklung | Wirkung |
| --- | --- |
| Stoßdämpfer · Barrikade | Fängt 1 / 2 / 3 Schadenspunkte je Treffer ab; mindestens ein Schadenspunkt kommt durch. Wirkt auch gegen Brecherladungen, Bodenwellen und Bastionangriffe. |
| Zwillingsläufe · Salventurm | Zwei unabhängig gezielte Geschosse; pro Geschoss 70 / 85 / 100 % des normalen Salvenschadens |
| Durchschlagkern · Railgeschütz | Je Kernstufe +15 Prozentpunkte Schaden gegenüber dem Geschütz ohne Kern und zwei zusätzliche durchschlagene Gegner |
| Frostnetz · Kryoturm | Verlangsamt auch Gegner im Umkreis des Treffers; Radius 75 / 95 / 115, Dauer 2,2 / 2,6 / 3 Sekunden; kein zusätzlicher Flächenschaden |
| Prismenfächer · Abfangturm | Fängt 2 / 3 / 4 Geschosse pro Aktivierung ab |
| Sprungspule · Induktionsturm | Trifft 2 / 3 / 4 zusätzliche Ziele statt eines; jeder Kettentreffer verursacht 70 % des direkten Schadens |

Forschung gilt für alle passenden Waffen oder Bauwerke in diesem Nachtwache-Lauf:

| Forschung | Wirkung pro Stufe | Freigabe | Maximum | Erster Preis |
| --- | --- | --- | ---: | ---: |
| Zieloptik | +70 Geschützreichweite | Sofort | 4 | 8 |
| Bergungsteam | +2 Bonusmünzen nach jeder Welle | Sofort | 4 | 7 |
| Reparaturdrohnen | +3 Haltbarkeit für gebaute Barrikaden in der Wellenpause, auch nach Zerstörung | Nach Welle 1 | 4 | 8 |
| Turmkondensatoren | +20 % Geschützschaden | Nach Welle 2 | 4 | 10 |
| Feldlazarett | +1 Heilung in der Wellenpause | Nach Welle 3 | 3 | 9 |
| Impulsspule | +45 EMP-Reichweite und +0,35 s Stilllegung; Stufe 2 und 4 geben je eine zusätzliche Ladung ab der nächsten Welle | Nach Welle 4 | 4 | 12 |
| Überkalibrierung | +8 % Waffen- und Geschützschaden; multipliziert den Schaden einschließlich anderer Schadensupgrades | Nach Welle 10 | Unbegrenzt | 16 |

Jede Forschungsstufe verteuert die nächste um 5 Münzen, bei Überkalibrierung um 8. Bauwerke und Forschung bleiben zwischen den Wellen bestehen. Noas Tod beendet die Nachtwache. Ein neuer Lauf setzt Ausrüstung, Forschung und Bauwerke zurück, der Rekord abgeschlossener Wellen bleibt gespeichert.

## Outfits und Speicherung

Die Outfitauswahl unter dem Hauptmenü verändert Kleidung, Lauf-, Sprung- und Duckbilder sowie Noas Porträts. Alle Varianten sind rein kosmetisch.

| Outfit | Freischaltung |
| --- | --- |
| Noa | Von Anfang an |
| Rostläuferin | Kapitel 3 abschließen |
| Gartenwache | Kapitel 5 abschließen |
| Nordstern | Kapitel 8 abschließen |
| Glutwache | Welle 5 der Nachtwache bestehen |
| Signalhüterin | Welle 15 der Nachtwache bestehen |
| Sturmwache | Welle 25 der Nachtwache bestehen |

Kapitelabschlüsse, Wellenrekord, Outfitauswahl und Toneinstellung werden lokal im Browser gespeichert. Abschlüsse früherer Vier-/Fünf-Kapitel-Versionen werden den entsprechenden Kapiteln der neuen Reihenfolge zugeordnet. **Kampagne fortsetzen** lädt auch nach dem Neuladen Münzen, Build und Kontrollpunkt. Ein bestätigter Neustart über die Kapitelauswahl ersetzt diesen Durchgang.

Die **Nachtwache speichert jede Werkstattpause automatisch**, einschließlich Käufen, Modulangebot, Forschung, Geschützen, Baukernen, Zielprioritäten und dem nächsten Risikoeinsatz. **Nachtwache fortsetzen** im Hauptmenü lädt diese Pause. Schließen oder Neuladen während einer Welle führt zur letzten gespeicherten Vorbereitung zurück. Nach Noas Tod wird dieser Lauf gelöscht; **Neue Nachtwache** ersetzt ihn ebenfalls. Der Rekord und freigeschaltete Outfits bleiben erhalten. Der Speicherstand liegt ausschließlich im lokalen Browser; ein anderer Browser hat ihn nicht.

## Steuerung

| Eingabe | Aktion |
| --- | --- |
| A / D oder Pfeiltasten links / rechts | Laufen |
| Leertaste oder Pfeil nach oben | Springen; kurze Betätigung für niedrigere Sprünge |
| Shift | Ducken |
| S oder Pfeil nach unten | Dünne Plattform nach unten verlassen |
| Q | Kurzer Ausweichschritt mit Schutzzeit, alle 1,1 s verfügbar |
| Maus bewegen und linke Taste halten | Zielen und schießen |
| F | Schießen; ohne Mausziel in Blickrichtung |
| 1 / 2 / 3 / 4 oder X | Waffe wählen / durch eigene Waffen schalten |
| R | Vorzeitig nachladen; leere Magazine laden automatisch |
| E | Station, Zelle, Wagen, Werkstatt oder Ausgang benutzen |
| E halten | Handrad, Brücke, Schutzraum, Vorratskiste, Filter oder Suchstrahl bedienen; Funkauftrag oder Feldreparatur in der Nachtwache |
| C / EMP-Knopf | Nachtwache: EMP auslösen |
| V / Rechtsklick | Nachtwache: Geschützziel markieren oder Marke löschen |
| M / Karte-Knopf | Kampagne: Karte und Auftrag öffnen / fortsetzen |
| Esc | Pause / fortsetzen; Intro überspringen; Kampagnenwerkstatt verlassen. Eine Nachtwache-Welle startet über ihren Startknopf. |
| Leertaste / Enter im Intro | Text sofort anzeigen / nächste Zeile |

Schildträger blocken frontale Treffer, senken ihren Schild während der Schusswarnung und kurz nach ihrer Salve. Scouts kündigen Doppelsalven an. Wächter feuern bei halber Gesundheit breitere Salven. Kontamination steigt in markiertem Staub und durch Säuretreffer; bei 100 % kostet sie einen Lebenspunkt und fällt auf 65 %. Dampfventile warnen gelb vor dem Ausstoß.

Im Pausen- und Niederlagenbildschirm erklärt das **Feldhandbuch** die Gegnertypen des aktuellen Abschnitts und ihre Gegenmaßnahmen.

**Noas Empfänger** zeigt in der Kampagnenpause einen Lageplan mit aktuellem Standort, Stationen, Toren, Werkstätten, Energiezellen und Ausgang. Der Archivwagen und geöffnete Wege entsprechen dem laufenden Spiel. Die Aufgabenliste berücksichtigt Pflichtgeräte und Wächter. Optionale Rettungen, Fundstücke und die nächste Werkstatt lassen sich markieren; der HUD-Pfeil folgt dann diesem Umweg. Nach dem Bergen oder beim Betreten der markierten Werkstatt gilt wieder der Hauptauftrag. Markierungen gelten bis zum Neuladen; Missionsfortschritt bleibt gespeichert. Das Funkprotokoll enthält die bis zu 40 gespeicherten Meldungen, neueste zuerst.

In der Nachtwache stehen die Werkstattbereiche direkt am Anfang. Das einklappbare **Einsatzbriefing** zeigt auch geschlossen Welle, Formation, Stellung, Wetter, Vertrag und EMP-Vorrat; erhöhter Gegnerschaden und Vertragsrisiken bleiben sichtbar. Neue Funkmeldungen, Rettungsantworten, Outfits und Baupläne werden ebenfalls in der Zusammenfassung angekündigt. Die ausführliche Gegneraufklärung und Einsatzwahl liegen im geöffneten Briefing.

Menüs lassen sich mit Tab durchlaufen und mit den Pfeiltasten scrollen. Enter oder Leertaste betätigen den fokussierten Knopf; eine Nachtwache-Welle beginnt erst über ihren Startknopf.

Nach einem Treffer ist Noa **0,65 Sekunden** vor weiterem Schaden geschützt (zuvor 1,1 Sekunden). Die eigenen Schutzzeiten von Ausweichschritt und Neustart bleiben davon unabhängig.

Auf Touch-Geräten gibt es zusätzliche Tasten einschließlich Waffenwechsel. Querformat empfiehlt sich. Ton ist anfangs aus und lässt sich in der Kopfzeile einschalten. Effektdateien laden im Hintergrund; eine stockende Soundanfrage hält den Spielstart nicht auf. Musik, Atmosphäre und Effekte halten bei Pause oder Stummschaltung an. Ein Fensterwechsel pausiert das laufende Spiel. Storyszenen berücksichtigen reduzierte Bewegung. Laufbilder haben eine gemeinsame Fußlinie und folgen der zurückgelegten Strecke.

## Aufbau und Assets

- **world.mjs:** Simulation, Kollisionen, Gegner, Projektile, Missionen und Umweltschäden; 120 feste Schritte pro Sekunde.
- **level.mjs / extra-levels.mjs / tunnels.mjs / new-levels.mjs / terrain*.mjs:** Acht Kampagnenkarten. Die ersten beiden nutzen exportierte Original-Kollisionsmasken; die weiteren haben eigene Geometrie.
- **campaign-save.mjs / save-file.mjs / save-ui.mjs:** Validierte Kampagnen-Kontrollpunkte, vollständige lokale Sicherung, Import, Reset und Rückgängig.
- **arsenal.mjs / workshop-ui.mjs:** Waffenwerte, Upgrades, Modulstapel, Kaufregeln und Werkstattoberfläche.
- **endless.mjs / defenses.mjs / nightwatch-upgrades.mjs / nightwatch-arenas.mjs:** Arenarotation, Wellen- und Alarmstufen, Belohnungen, Bauplätze, Geschützentwicklungen und Forschung.
- **custom-arena.mjs / arena-editor.mjs / arena-mission-editor.mjs / arena-library.mjs / arena-props.mjs:** Dateiformat, Bauplan, eigene Einsätze, lokale Sammlung und gemeinsame Pixelkulissen.
- **combat.mjs / sapper.mjs:** Projektiltreffer, Kettenentladungen, Brecher und ihre Sprengladungen.
- **nightwatch-conditions.mjs / nightwatch-weather-art.mjs / nightwatch-save.mjs:** Risikoeinsätze, Flut, Blitze und gespeicherte Wellenpausen.
- **nightwatch-ops.mjs / support-enemies.mjs / siege-boss.mjs:** Funkaufträge, Rettungsgeschichte, EMP, Unterstützungseinheiten und Leitwächter.
- **nightwatch-ui.mjs / nightwatch-art.mjs:** Taktiktafel, Nachtwache-HUD, Schiffe, Drohnen, Leitwächter und Impulseffekte.
- **interactions.mjs / guidance.mjs / setpieces.mjs:** Geräte, Tore, Zielführung und sichtbare Storyereignisse.
- **render.mjs / scenes.mjs / story.mjs / cosmetics.mjs:** Canvas, Kamera, Sprites, Magazine, Szenen, Dialoge und Outfitfreischaltungen.
- **main.mjs / audio.mjs:** Eingaben, Menüs, HUD, Speicherung, Spielschleife und stummschaltbarer Ton.

Fertige Assets liegen bei. Zum erneuten Export werden Python mit Pillow, Node.js und ffmpeg benötigt:

~~~sh
python3 browser/tools/export_assets.py
python3 browser/tools/export_campaign.py
python3 browser/tools/export_nightwatch.py
python3 browser/tools/export_nightwatch_audio.py
~~~

Nur die ergänzten Pixelbilder neu erzeugen, ohne Audiodateien zu verändern:

~~~sh
python3 browser/tools/export_campaign.py --art-only
python3 browser/tools/export_nightwatch.py
~~~

Originalfigur, Energieanzeige, Trommel, Gegner, Münzen, erste Levelbilder und mehrere Sounds stammen aus dem Repository. Ergänzte Pixelbilder und Kleidungsvarianten verwenden die bestehende Palette. Neue Waffenklänge variieren vorhandene Samples; der Lichtbogenwerfer ergänzt einen kurzen synthetischen Frequenzabfall. Ein gemeinsamer Kompressor begrenzt Pegelspitzen bei vielen gleichzeitigen Effekten. Quellen und ursprüngliche Lizenzhinweise stehen in [assets/README.md](assets/README.md).

## Prüfen

Node.js ab Version 18, ohne zusätzliche Pakete:

~~~sh
node --test browser/tests/*.test.mjs
~~~

Die Verhaltenstests decken Bewegung, Kämpfe, Magazine, Waffenwechsel, die verkürzte Trefferschutzzeit, Käufe, Stapelgrenzen, Eskorte, Reparaturen, Storyinteraktionen, Wellen und Bauwerke ab. Die Nachtwache-Tests prüfen Rail-Durchschläge, Kryoverlangsamung, Forschung, Schadens- und Reichweitengewinne, Wellenversorgung, Ascheregen und Skalierung. Acht vollständige Kampagnendurchläufe verwenden die tatsächlichen Karten ohne Käufe. Weitere Kampfdurchläufe erreichen mit regulär verdienten Käufen Welle 15, erledigen Funkaufträge und entwickeln beide Geschützplattformen mit geborgenen Baukernen. Gezielte Tests prüfen außerdem die Lichtbogenkette, Risikoprämien, Blitzdeckung, Flut, Speichern/Fortsetzen, beschädigte Speicherstände, Brecher und manuelle Zielmarkierung. Weitere Tests decken EMP, Feldreparatur, Störungen, Zielprioritäten, Kryobruch, Kernmodule, Bossphasen, ausweichbare Bodenwellen und Alarmstufen ab. Platzierungstests prüfen Boden, freie Wege, Sammelobjekte und Spawnpunkte einschließlich Belagerungsgegnern. Automatische Steuerung und Fixtures liegen ausschließlich im Testbereich.

Die Browserprüfungen umfassen die acht Kapitel sowie Nachtwache-Durchläufe über Tastatur- und Mausereignisse. Ein Lauf mit dem normalen Browser-Zeitablauf, regulären Käufen und auf Türme und Barrikaden verteilten Kernen besteht 25 Wellen und alle zugehörigen Funkaufträge; er endet durch einen Läufer-Ansturm in Welle 26. Weitere Läufe mit anderen Turmkombinationen enden regulär in Welle 23. Die Prüfungen umgehen weder Schaden noch Kosten. Weitere Checks prüfen Werkstattkäufe, Waffenentwicklung, Modulstapel, Baukäufe, Kernentwicklung, Nachladepause, Neustart, Outfit- und Rekordspeicherung, Speichern/Fortsetzen sowie die Darstellung bei Desktop- und schmalen Viewports. Ein Fensterwechsel friert die Simulation ein und löst gehaltene Lauf- und Feuertasten. Alle Browserprüfungen liefen ohne Ton.

Zusätzliche Simulationen vergleichen vier Waffen mit vier Turmpaaren sowie die Verteilung von Kernen auf Mauern oder Geschütze unter verschiedenen Risikoeinsätzen. Isolierte Bastionkämpfe prüfen Welle 25, 35 und 45 auf allen drei Karten, von beiden Seiten und mit beziehungsweise ohne EMP. Das sind gezielt vorbereitete Gefechte, keine vollständigen Durchläufe bis Welle 45. Neue Musik und Effekte werden mit OfflineAudioContext dekodiert und auf ungültige Werte, Schleifenübergänge und Pegel im gemeinsamen Mix geprüft. Automatisierte Durchläufe ersetzen keine langfristige Balanceprüfung mit menschlichen Spielern; die stille Audioprüfung ersetzt keine Hörprobe.

Die Editor-Prüfungen umfassen Datei-Rundreisen, ungültige Importe, freie Funkpunkte und Standflächen, beständige Geometrie über Arenenwechsel sowie alle drei Aufträge auf dem leeren Plan und den beiden Beispielen. Browserprüfungen bei 1440×1000, 390×844 und 844×390 decken Setzen, Ziehen, Pfeiltasten, Rückgängig, Vorlagen, Export/Import, Neuladen, versetzte Geschützkäufe und Neustart ab. Ein gezieltes Todes-Fixture prüft, dass auch hohe Testwellen keine Rekorde verändern und vorhandene Nachtwache-Speicherstände bytegleich erhalten bleiben.

Die erweiterte Editor-Prüfung deckt außerdem eigene Wellen mit exakt passendem Gegnermix, Wetter und Abschluss, Kulissen, Sammlungskopien, Entfernen/Wiederherstellen, Speicherplatzfehler und konkurrierende Tabs ab. Ein Abschluss-Fixture prüft die unveränderte reguläre Progression und den Neustart mit dem Autoren-Vorrat. Die Beispielmissionen werden zusätzlich mit normalen Browserbildern, Eingaben und bezahlten Käufen durchgespielt; die Beobachtung und Steuerung liegen ausschließlich im Testharness.
