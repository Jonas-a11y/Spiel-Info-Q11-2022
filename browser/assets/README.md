# Asset-Herkunft

Die Bilder und Audiodateien werden von `browser/tools/export_assets.py`, `browser/tools/export_campaign.py`, `browser/tools/export_nightwatch.py` und `browser/tools/export_nightwatch_audio.py` erzeugt. Zum Spielen genügen die fertigen Dateien.

| Browser-Datei | Grundlage |
| --- | --- |
| player-run.png / player-portrait.png | Bilder/Objekte/Test 2 Animation running 1.gif |
| player-jump.png | Bilder/IO/1 complete jump.gif |
| health.png | Stabile Endbilder aus Bilder/IO/Health_gifs/Health1.gif bis Health7.gif, volle Batterie aus Health8.png |
| magazine-reload.png | Bilder/IO/reload.webp |
| magazine-shot-1.png bis magazine-shot-4.png | Bilder/IO/Trommel Schuss 1.webp bis 4.webp |
| sky.png / ruins.png / foreground.png | Die drei V3-Bildebenen unter Bilder/Level 1 |
| ruins-2.png / foreground-2.png | Bilder/Level 2/Level2_NotOverlay.png / Level2_Overlay.png |
| turret.png / turret-barrel.png | Bilder/downloads/turret1.png / turret_2.png |
| soldier-idle.png / soldier-walk.png | Bilder/downloads/enemy trooper.png / enemy trooper_walk.png |
| coins.png | coins/coin_01.png bis coin_08.png |
| player-crouch.png | An die Originalfigur angepasste Pixelzeichnung von Codex |
| signal.png / gate.png / medkit.png / cell.png / drone.png / platform.png | Ergänzende Pixelzeichnungen von Codex |
| audio/shot.mp3 | Sounds/Player/170161__timgormly__8-bit-laser.aiff |
| audio/jump.mp3 | Sounds/Player/399095__plasterbrain__8bit-jump.flac |
| audio/hit.mp3 | Sounds/Player/143610__dwoboyle__weapons-synth-blast-02.wav |
| audio/empty.mp3 | Sounds/Player/547711__flubek__outofammo.wav |
| audio/city.mp3 | Sounds/Background/696485__gis_sweden__minimal-tech-background-music-mtbm02.wav |
| audio/forest.mp3 | Sounds/Background/671900__bertsz__calm-background-music.mp3 |
| audio/reload.wav / dash.wav / destroyed.wav / land.wav | Kurze, deterministisch erzeugte Geräusch-/Tonmischungen von Codex |
| archive-back.png / archive-front.png | Neue Pixelzeichnungen von Codex: Wartungstrakt, beschädigter Reaktor und Notfallarchiv |
| tunnels-back.png / tunnels-front.png | Neue Pixelzeichnungen von Codex: Rundbögen, Entwässerung und Schleusengänge |
| coast-back.png / coast-front.png | Neue Pixelzeichnungen von Codex: Hafen, Küste und Leuchtturm |
| rail-back.png / rail-front.png | Neue Pixelzeichnungen von Codex: Güterwagen, Schienen und Verladekräne |
| gardens-back.png / gardens-front.png | Neue Pixelzeichnungen von Codex: Glasbögen, Pflanzenreihen und Filtertanks |
| seawall-back.png / seawall-front.png | Neue Pixelzeichnungen von Codex: Sturmdeich, Wellen und Wartungsstege |
| night-back.png / night-front.png | Neue Pixelzeichnungen von Codex: Inselantenne, Meer, beleuchtete Inselhäuser, Wolken, Sterne und nächtliche Verteidigungsarena |
| night-dock-back.png / night-breakwater-back.png | Neue Pixelzeichnungen von Codex im Vier-Pixel-Raster: Trockendock mit angehobenem Schiff, Verladekräne und offener Wellenbrecher mit Reaktor an der fernen Küste |
| player-run / player-jump / player-crouch / player-portrait mit Suffix -rust, -garden, -north, -ember, -signal, -storm | Kleidungsvarianten der vorhandenen Figur; Palette im Kampagnenexport angepasst, Animation und Gesicht bleiben erhalten |
| lift.png / vent.png / radiation-sign.png / echo-portrait.png | Ergänzende Pixelzeichnungen von Codex in der Farbpalette des Spiels |
| ila-portrait.png | Neues Pixelporträt von Codex für die Überlebende im Schutzraum |
| mira-portrait.png | Neues Pixelporträt von Codex: Mira mit Küstenjacke und Rettungsweste, für Szenen und Funksprüche |
| audio/archive.mp3 / coast.mp3 | Neue, deterministisch synthetisierte 30-Sekunden-Kompositionen von Codex, ohne externe Samples |
| audio/night-quay.mp3 / night-dock.mp3 / night-breakwater.mp3 | Drei neue 40-Sekunden-Stereokompositionen von Codex bei 96 BPM: gemeinsamer Harmoniekreis, unterschiedliche Puls-, Metall- und Glockenstimmen; ohne externe Samples |
| audio/steam.mp3 / radio-static.mp3 / beacon.mp3 | Synthetisierter Dampf, Funkrauschen und Schlussakkord von Codex |

Originalanimationen werden mit transparentem Hintergrund auf einheitliche Frame-Flächen exportiert. Die Laufbilder werden an derselben Fußlinie ausgerichtet. Die Batterie enthält acht Füllstände; im Spiel wird der Anteil der aktuellen an den maximalen Lebenspunkten darauf abgebildet. Levelbilder werden auf die Browser-Weltgröße skaliert. Die Kollisionsrechtecke in src/terrain.mjs und src/terrain2.mjs stammen aus den originalen Level1_11200x1080_V1_Collisions.png und Level2_Collisions.png. Drei zusätzliche Gerüstplattformen sind in den Daten des zweiten Kapitels definiert. Originalaufnahmen werden normalisiert und als MP3 komprimiert.

Die ursprünglichen Herkunfts- und Lizenzhinweise stehen in [contributions.txt](../../contributions.txt). Dort wird unter anderem Dadsky genannt; die Zuordnung zu einzelnen Dateien ist nicht vollständig dokumentiert. Die vorhandenen Geschützvorlagen verweisen auf Overwatch. Die ursprünglichen externen Assets behalten ihre Herkunft.

Waffen, Läufermarkierung, Säurespucker, Mörser, Bauplatzmarkierungen, Barrikaden und automatische Geschütze werden im Canvas mit derselben Pixelpalette gezeichnet. Salven-, Rail- und Kryotürme haben eigene Laufkonturen und Farben; Frostüberlagerung und Eliteumrandung zeigen ihre Kampfeffekte. Die Waffen- und Turmklänge verwenden bestehende Samples mit eigenen Lautstärken und Tonhöhen. Für diesen Ausbau wurden keine weiteren Audiodateien erzeugt.

Schweißerdrohnen, Störer, Sucherdrohnen und der Leitwächter ergänzen die vorhandenen Gegnerformen als Canvas-Pixelzeichnungen. Reparaturstrahlen, Störverbindungen, EMP-Ringe, Sperrfeuermarkierungen und Bodenwellen machen ihre Mechaniken sichtbar. Die Nachtwache zeichnet Wasserreflexe, ein Suchlicht und gerettete Boote hinter der Arena; reduzierte Bewegung hält diese Hintergrundanimationen an. Kernmodule ergänzen die Geschütze um helle Rahmen und Stufenmarkierungen.

EMP, Reparatur, Frost, Kryobruch und Leitwächter verwenden neu abgestimmte Lautstärken und Tonhöhen vorhandener Aufnahmen. Rettungserfolg und Bossankunft haben eigene kurze synthetische Tonfolgen. Alle Effekte laufen durch die vorhandene Stummschaltung; dieser Ausbau fügt keine externen Samples oder neuen Audiodateien hinzu.

Der Lichtbogenwerfer, Brecher, Kettenblitze, Flutflächen, Blitzvorwarnungen und Zielmarkierungen sind weitere Canvas-Zeichnungen. Ab späteren Wellen verändert eine sanfte Morgenlichtschicht den Himmel. Signalhüterin und Sturmwache verwenden dieselbe Animation mit hellgrauer beziehungsweise violetter Kleidung. Die bestehenden Bilddateien bleiben unverändert.

Der Lichtbogenklang kombiniert das vorhandene Ausweich-Sample mit einem gefilterten, abfallenden Sägezahnton. Ein Web-Audio-Kompressor fängt überlagerte Effekte ab. Pegelprüfungen werden offline gerendert; sie erfordern keine hörbare Wiedergabe und ersetzen keine Abnahme nach Gehör.

Die Bastion, Abfang- und Induktionstürme sind zusätzliche Canvas-Pixelzeichnungen. Zielmarken, ein Trefferbalken, Abfangstrahlen und Kettenentladungen zeigen ihre Wirkung. Die Wartungsdächer und Stege werden aus denselben Daten wie ihre Kollisionen gezeichnet. Langsam bewegte Kranhaken ergänzen das Trockendock. Abfangen und Bastion-Vorwarnung haben eigene kurze synthetische Tonfolgen; die Induktion verwendet das vorhandene Ausweich-Sample mit angepasstem Pegel und Tonhöhe.

Barrikaden mit Stoßdämpfern erhalten helle Seitenplatten und eine goldene Markierung je Kernstufe. Diese Ergänzungen werden direkt im Canvas gezeichnet.

Die Nachtwache-Musik entsteht aus Sinustönen und gewichteten Obertönen. Lange Töne laufen beim Export über das Schleifenende hinaus in den Anfang zurück. Die Stücke wechseln mit der Stellung; innerhalb derselben Stellung werden sie nicht neu gestartet. Der Export benötigt nur die Python-Standardbibliothek und ffmpeg.

Hafenlaternen, Versorgungskisten, Funkantennen, Strahlenwarnungen, Signalbojen und Pflanzkisten im Stellungsbau sind eigene Canvas-Pixelzeichnungen in `src/arena-props.mjs`. Editor, Sammlungsvorschau und Spiel verwenden dieselben Zeichnungen. Drei Lichttypen pulsieren langsam; die bestehende Einstellung für reduzierte Bewegung friert diese Animation ein. Die Objekte benötigen keine externen Bilder und haben keine Kollision.
