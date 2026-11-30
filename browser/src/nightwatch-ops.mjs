import { transmit } from './story.mjs';

const calls = [
  { boat: 'MÖWE', name: 'Eine Stimme im Nebel', text: 'Hier ist die Möwe. Unser Kompass dreht sich nur noch. Könnt ihr das Westrelais auf unsere Frequenz stellen?', reply: 'Möwe verstanden. Wir sehen euer Licht. Drei Menschen an Bord – wir kommen nach Hause.' },
  { boat: 'LATERNE', name: 'Verlorene Koordinaten', text: 'Unsere Seekarte ist ausgefallen. In drei Datenkapseln liegen die alten Tonnenpositionen. Ohne sie fahren wir auf die Felsen.', reply: 'Die Route ist da. Wir haben die erste Tonne passiert. Danke, Noa.' },
  { boat: 'NORDSTERN', name: 'Ein schmales Sendefenster', text: 'Draußen treibt ein Schlauchboot ohne Funk. Haltet den mittleren Sender acht Sekunden offen. Ich lotse sie mit unserem Suchlicht.', reply: 'Suchlichtkontakt. Wir ziehen sie an Bord. Jemand hat eine Katze in einer Brotdose mitgebracht. Sie lebt auch.' },
  { boat: 'ILA', name: 'Die letzte Fähre', text: 'Im Schutzraum erzählt man von einer Fähre, die nie angekommen ist. Ich habe ihre Kennung gefunden. Versuchen wir es noch einmal.', reply: 'Eine Antwort. Sie hatten den Motor abgestellt, um Treibstoff zu sparen. Sie haben auf jemanden gewartet. Auf uns.' },
  { boat: 'ECHO', name: 'Stimmen bewahren', text: 'Drei beschädigte Speicher tragen Notrufe. Berge sie, bevor die Wachmaschinen darüber hinwegziehen. Diesmal sind es keine alten Aufzeichnungen.', reply: 'Daten rekonstruiert. Zwei Stimmen, eine Position. Mira schickt die Nordstern los.' },
  { boat: 'MIRA', name: 'Licht für die Heimkehr', text: 'Der Staub nimmt uns die Sicht. Wenn du den Sender hältst, kann ich den Booten einen Weg zwischen den Wracks zeigen.', reply: 'Sie sind durch. Auf dem ersten Boot stehen Menschen an der Reling und halten Taschenlampen hoch.' },
  { boat: 'ILA', name: 'Das Kind am Funk', text: 'Ein Junge wiederholt auf dem Westkanal immer denselben Straßennamen. Seine Familie sitzt in einem Ruderboot. Stimme das Relais ab, damit er mich hören kann.', reply: 'Er hat aufgehört, die Adresse zu wiederholen. Jetzt erzählt er mir von seinem Hund. Wir reden weiter, bis sie am Kai sind.' },
  { boat: 'LATERNE', name: 'Die schwimmende Apotheke', text: 'Ein Fischer hat Medikamente aus der Klinik gerettet. Die Tonnenkarte ist beschädigt. Berge die drei Navigationskapseln, dann führen wir ihn durch.', reply: 'Der Fischer ist da. Er wollte wissen, ob jemand seine Kühlkiste braucht. Ila hat zum ersten Mal seit Stunden gelacht.' },
  { boat: 'ECHO', name: 'Eine zweite Frequenz', text: 'Neues Signal: Festlandstation Süd. Ihr Sender ist zu schwach für eine Antwort. Halte unser Sendefenster offen; ein Boot vor der Küste kann die Nachricht weitertragen.', reply: 'Nachricht bestätigt. Auf dem Festland lebt noch jemand. Das Boot hat ihre Position übertragen. Ich habe sie gespeichert. Nicht als Archiv. Als Ziel.' },
  { boat: 'NOA', name: 'Der leere Kanal', text: 'Auf dieser Frequenz hat Mira drei Tage auf mich gewartet. Jetzt höre ich dort ein Klopfen. Bitte lass es keine alte Aufnahme sein. Ich stimme das Relais ab.', reply: 'Keine Aufnahme. Ein Mann mit kaputtem Mikrofon. Er hat mit einem Löffel gegen den Sender geklopft. Mira holt ihn ab.' },
  { boat: 'ILA', name: 'Namen statt Nummern', text: 'In den Datenkapseln stehen die Passagiere eines vermissten Kutters. Berge sie. Vielleicht wartet hier jemand auf genau diese Namen.', reply: 'Eine Frau am Kai hat den Namen ihrer Mutter gehört. Sie ist zum Boot gelaufen, bevor die Leine fest war. Ich habe sie gelassen.' },
  { boat: 'MIRA', name: 'Eine Fahrt zurück', text: 'Die Nordstern fährt noch einmal hinaus. Diesmal kommen Freiwillige mit. Halte den Sender, bis sie das Boot an der alten Mole gefunden haben.', reply: 'Beide Boote kommen zurück. Die Menschen an Bord fragen nicht mehr nur, wo sie schlafen können. Sie fragen, wo sie helfen können.' },
  { boat: 'NORDSTERN', name: 'Zwischen zwei Lichtern', text: 'Der neue Sender am Festland antwortet. Wir müssen beide Frequenzen abstimmen, sonst verlieren wir das Versorgungsboot dazwischen.', reply: 'Beide Lichter sind zu sehen. Wir haben Wasser und Werkzeug an Bord. Morgen fahren wir diese Strecke wieder.' },
  { boat: 'ECHO', name: 'Was wir mitnehmen', text: 'Die letzten Kapseln enthalten Saatgutlisten und die Adresse einer Werkstatt. Ein Boot wartet auf den sicheren Weg. Aus Evakuierung wird Versorgung.', reply: 'Route übermittelt. Jemand hat Samen in einem Schuhkarton an Bord gebracht. Unvollständige Inventarliste. Vollständige Hoffnung.' },
  { boat: 'MIRA', name: 'Das zweite Feuer', text: 'Auf dem Festland steht ihre Antenne. Halte das Sendefenster für den ersten gemeinsamen Ruf offen. Ein letztes Boot dieses Konvois ist noch draußen.', reply: 'Da ist die Antwort. Zwei Sender, eine Route. Das Boot hat beide gehört. Unser Licht ist nicht mehr allein.' },
  { boat: 'ECHO', name: 'Eine Brücke aus Stimmen', text: 'Der Sender am Festland reicht bis zu einer zweiten Bucht. Koppel nacheinander beide Seitenrelais. Ich zeige dir zuerst das erste, dann das zweite Ziel. Zusammen tragen sie den Ruf weiter.', reply: 'Beide Relais gekoppelt. In der zweiten Bucht hat ein Boot geantwortet. Die Menschen dort hatten unser Licht noch nie gesehen.' },
  { boat: 'ILA', name: 'Kein Trinkwasser', text: 'Ein Dorf meldet verdorbene Brunnen. In den drei Kapseln liegen Messwerte der Küste. Berge sie, damit unser Wasserboot einen unbelasteten Anlegeplatz findet.', reply: 'Das Wasserboot ist durch. Sie haben am Ufer einen Tisch aufgestellt. Jeder bringt einen Becher mit.' },
  { boat: 'MIRA', name: 'Die offene Schleuse', text: 'Am alten Sperrwerk bewegt sich eine Maschine mit Sprengladung. Halte den Sender für das letzte Räumboot offen. Die Brecher dürfen dich nicht am Terminal festsetzen.', reply: 'Räumboot angekommen. Niemand ist mehr im Sperrwerk. Noa, lass die Maschinen gegen Beton kämpfen. Wir brauchen dich hier.' },
  { boat: 'NORDSTERN', name: 'Ein Weg für die Kleinen', text: 'Auf der Außenmole warten Kinder aus der Südbucht. Koppel beide Relais; die Nordstern braucht die ganze Frequenzstrecke, bis wir sie an Bord haben.', reply: 'Alle an Bord. Einer hat gefragt, ob es auf der Insel eine Schule gibt. Ich habe gesagt: Noch nicht.' },
  { boat: 'NOA', name: 'Miras Handschrift', text: 'Die Kapseln tragen Inventarlisten aus dem gläsernen Garten. Auf einer steht Miras Name. Ich berge alle drei. Das Saatgutboot soll nicht an der falschen Mole warten.', reply: 'Es sind ihre Listen. Zwischen Pumpennummern steht: Sonnenblumen, wenn es wieder Erde gibt. Das Boot bringt die Kisten zu Ila.' },
  { boat: 'ECHO', name: 'Die erste Wetterkarte', text: 'Drei Küstenstationen messen den radioaktiven Staub. Halte unser Sendefenster offen. Ein Versorgungsboot braucht die gemeinsame Warnung vor seiner letzten Passage.', reply: 'Messung übertragen. Das Boot hat den Staubstreifen umfahren. Die Karte zeigt jetzt auch Stellen, an denen man wieder bleiben kann.' },
  { boat: 'ILA', name: 'Stunde eins', text: 'Wir haben einen Tisch, Kreide und zwölf Kinder. Ihr Lehrer sitzt noch auf einem Boot zwischen den Buchten. Koppel die beiden Relais, damit wir ihn herführen können.', reply: 'Der Lehrer ist da. Seine erste Frage war, was die Kinder schon wissen. Sie haben ihm erklärt, wie man ein Funkgerät repariert.' },
  { boat: 'MIRA', name: 'Der Kühlkreis', text: 'Ein altes Wartungsteam hat Messdaten von Block 7 geschickt. Berge die Kapseln. Ihr Boot bringt Filter, mit denen wir den verstrahlten Staub am Anleger binden können.', reply: 'Filter angekommen. Den Reaktor holen wir nicht zurück. Aber wir müssen nicht jeden Fehler von damals wiederholen.' },
  { boat: 'NORDSTERN', name: 'Nicht nur eine Richtung', text: 'Zum ersten Mal fahren wir mit Vorräten hinaus. Halte den Sender offen, bis das Rückboot den sicheren Korridor erreicht hat. Heute bringen wir etwas hin.', reply: 'Versorgung übergeben, Rückboot im Hafen. Auf dem Festland hat jemand Brot gebacken. Mira bringt dir ein Stück mit.' },
  { boat: 'ECHO', name: 'Ein Netz statt eines Turms', text: 'Die Südbucht hat ihren eigenen Sender gebaut. Koppel beide Relais für die erste durchgehende Verbindung. Danach kann das Postboot auch hinter der Landzunge funken.', reply: 'Verbindung steht. Das Postboot ist angekommen. Fällt unser Sender aus, kennen die anderen jetzt trotzdem den Weg.' },
  { boat: 'ILA', name: 'Die Liste am Kai', text: 'In drei Kapseln stehen Namen aus den Schutzräumen. Berge sie für das Suchboot. Menschen sollen erfahren, wer noch lebt, bevor wieder ein Tag vergeht.', reply: 'Die Liste hängt am Kai. Daneben liegt ein Bleistift. Jemand hat den Namen seiner Schwester gefunden und einen Kreis darum gemacht.' },
  { boat: 'NOA', name: 'Kein altes Band', text: 'Ich kenne das Rauschen auf diesem Kanal. So klang Mira im Fabrikhof. Halte ich den Sender offen, hört uns ein Boot mit einem kaputten Empfänger. Diesmal weiß ich, wer antwortet.', reply: 'Sie haben uns gehört. Mira steht neben mir. Wir müssen keine Aufnahme mehr abspielen, um ihre Stimme zu hören.' },
  { boat: 'MIRA', name: 'Die Ablösung', text: 'Aus der Südbucht kommt eine neue Wache. Koppel beide Relais und führe ihr Boot durch. Du musst diese Insel nicht jede Nacht allein halten.', reply: 'Die neue Wache geht an Land. Sie bringt eigene Werkzeuge mit. Einer fragt dich, wie du den Kryoturm eingestellt hast.' },
  { boat: 'ECHO', name: 'Was noch fehlt', text: 'Drei Kapseln markieren Buchten ohne Funkkontakt. Berge sie für den nächsten Suchtrupp. Unsere Karte wird größer. Die leeren Stellen verschwinden noch nicht.', reply: 'Positionen gesichert. Das Suchboot ist zurück und nimmt die nächste Route mit. Ich lösche keine unbestätigten Stimmen.' },
  { boat: 'MIRA', name: 'Ein Morgen zum Bleiben', text: 'Draußen wird es hell. Halte das Sendefenster für dieses letzte Boot offen. Danach übernehmen wir gemeinsam. Kein Abschied, Noa. Nur das Ende einer Schicht.', reply: 'Boot festgemacht. Du hast mich gesucht und einen Hafen gefunden. Wenn du weiterwachst, bleiben wir bei dir. Das Licht geht nicht aus.' },
  { boat: 'ILA', name: 'Die Rückseite der Karte', text: 'Die ersten Familien wollen zurück an die Südbucht. Koppel beide Relais für ihr Erkundungsboot. Niemand zieht um, bevor wir wissen, wie viel Staub dort liegt.', reply: 'Das Boot ist zurück. Nicht überall ist es sicher. Aber auf der Rückseite ihrer Karte stehen jetzt drei Häuser, die noch bewohnbar sind.' },
  { boat: 'ECHO', name: 'Ein falscher Befehl', text: 'Die Maschinen erhalten weiter Räumungsbefehle aus Block 7. Berge die drei Protokollkapseln. Ein Wartungsboot kann den alten Sender erreichen, wenn wir seine Kennung verstehen.', reply: 'Wartungsboot angekommen. Der Befehl lautet: Gebiet leer halten. Der Empfänger hat seit dem Unfall nie gefragt, für wen.' },
  { boat: 'MIRA', name: 'Menschen im Trockendock', text: 'Im Dock wird die Nordstern repariert. Ein kleines Ersatzboot übernimmt ihre Route. Halte den mittleren Sender; die neue Besatzung kennt noch keine der Untiefen.', reply: 'Sie haben angelegt. Der Steuermann hat eine Liste mit allem geschrieben, was er falsch gemacht hat. Keiner musste gerettet werden. Ich sage, das zählt.' },
  { boat: 'NOA', name: 'Miras Werkzeugkiste', text: 'Zwei Frequenzen, zwei Buchten. Ich kopple die Relais für das Werkstattboot. Mira schickt ihre alte Werkzeugkiste mit. Sie hat jedes Fach beschriftet. Außer einem.', reply: 'Boot da. Im unbeschrifteten Fach liegt das Foto aus unserer Küche. Sie sagt, eine Werkstatt braucht etwas, das man nicht reparieren muss.' },
  { boat: 'ECHO', name: 'Der zweite Räumungsbefehl', text: 'Eine Bastion verfolgt das Wartungssignal. Berge die drei Kapseln, damit unser Boot die Frequenz wechseln kann. Wenn sie einen Bauplatz visiert, liegt ihr Kern offen.', reply: 'Frequenz gewechselt. Das Wartungsteam ist im Hafen. In den Kapseln steht ein Zugang zum Notkühlsystem. Zum ersten Mal eine Anweisung, die jemandem hilft.' },
  { boat: 'ILA', name: 'Eine saubere Leitung', text: 'Ein Boot bringt neue Filter für die Wasserstelle. Halte den Sender für seine letzte Passage. Die Kinder haben aufgehört, die Becher nach jeder Ausgabe zu zählen.', reply: 'Filter eingebaut. Das Wasser wird weiter geprüft. Aber heute müssen wir keinen Brunnen mehr leerpumpen, um morgen genug zu haben.' },
  { boat: 'NORDSTERN', name: 'Wieder auf See', text: 'Hier Nordstern. Motor läuft ruhig. Koppel beide Relais für unsere erste Fahrt nach der Reparatur. Wir holen das Notkühlteam ab.', reply: 'Alle wieder an Land. Mira hat auf der ganzen Rückfahrt die Temperaturanzeige angesehen. Danach den Horizont. Beides sah gut aus.' },
  { boat: 'ECHO', name: 'Keine Wunder', text: 'Berge die Messkapseln des Notkühlteams. Ihr Boot wartet auf die Auswertung. Der Reaktor wird nicht gesund. Aber vielleicht lässt sich verhindern, dass noch mehr Staub aufsteigt.', reply: 'Temperatur fällt langsam. Die Werte sind dreimal bestätigt. Das Boot ist zurück. Ich speichere auch die schlechten Messungen. Sonst wissen wir nicht, was besser geworden ist.' },
  { boat: 'NOA', name: 'Die erste Post', text: 'Das Postboot hat Briefe ohne Adresse an Bord. Halte ich den Sender offen, hören die anderen Buchten unsere Namensliste. Vielleicht weiß jemand, wo sie hingehören.', reply: 'Ein Brief ist angekommen. Auf dem Umschlag stand nur: An den Mann, der uns die Leiter gehalten hat. Am Kai haben sich drei Männer gemeldet.' },
  { boat: 'MIRA', name: 'Drei feste Lichter', text: 'Nordkai, Trockendock, Wellenbrecher. Koppel beide Relais für den Versorgungsdienst. Wir bringen heute die drei Stellungen auf denselben Plan.', reply: 'Versorgungsboot fest. An jeder Stellung hängt eine Uhr. Zum ersten Mal warten wir auf eine verabredete Ankunft.' },
  { boat: 'ILA', name: 'Das Beet am Sender', text: 'Berge die Datenkapseln mit den Bodenproben. Das Gartenboot bringt saubere Erde in Säcken. Wir müssen wissen, wo die Kinder sie auskippen dürfen.', reply: 'Das erste Beet liegt hinter dem Sender. Niemand weiß, ob die Sonnenblumen hier wachsen. Zwölf Kinder werden sehr genau darauf aufpassen.' },
  { boat: 'ECHO', name: 'Auch ohne mich', text: 'Halte das Sendefenster für ein Boot mit einfachen Funkgeräten. Jede Bucht bekommt eins. Wenn mein Speicher ausfällt, sollen ihre Stimmen trotzdem weiterkommen.', reply: 'Geräte übergeben. Der erste Ruf kam ohne meine Weiterleitung an. Ich habe ihn trotzdem gehört. Das reicht mir.' },
  { boat: 'MIRA', name: 'Die eigene Stimme', text: 'Die neue Wache bedient heute die Relais. Koppel zuerst beide Verbindungen für ihr Übungsboot. Danach erklären sie dir den Rückweg. Lass sie ausreden, Noa.', reply: 'Das Boot ist am Kai. Kein versprochenes Wunder, kein letzter Funkspruch. Nur jemand, der gelernt hat, wie es geht.' },
  { boat: 'NOA', name: 'Was wir aufschreiben', text: 'In den drei Kapseln liegen unsere sicheren Wege. Ich berge sie für das Kartenboot. Auf meiner ersten Karte stand nur Miras Name. Jetzt reicht die Rückseite nicht mehr.', reply: 'Neue Karten verteilt. Mira hat eine an die Werkstatttür gehängt. Neben dem Plan steht in ihrer Schrift: Falls jemand nach uns sucht.' },
  { boat: 'MIRA', name: 'Das Licht gehört allen', text: 'Noch ein Boot ist draußen. Halte den Sender, bis es die Bojen erreicht. Danach senden die drei Buchten gemeinsam. Wir müssen das Licht nicht mehr allein tragen.', reply: 'Das Boot ist angekommen. Drei Antworten auf unserer Frequenz. Geh, wenn du müde bist. Bleib, wenn du noch wachen willst. Hier wartet jetzt immer jemand.' },
];
const continuingCalls = [
  { boat: 'NORDSTERN', name: 'Nächster Konvoi', text: 'Ein weiterer Konvoi kommt an die Küste. Koppel beide Seitenrelais auf seinem Kanal. Wir halten die Route offen.', reply: 'Konvoi bestätigt. Das erste Boot hat die Insel erreicht. Die anderen folgen dem Licht.' },
  { boat: 'ECHO', name: 'Sichere Fahrrinne', text: 'Die Strömung hat die Tonnen versetzt. Berge die aktuellen Koordinaten aus drei Kapseln, damit das nächste Boot sicher durchkommt.', reply: 'Seekarte aktualisiert. Das Versorgungsboot ist durch die Fahrrinne. Diese Route bleibt auf der Karte.' },
  { boat: 'MIRA', name: 'Das Licht bleibt an', text: 'Ein Boot meldet sich aus dem Staub. Halte den mittleren Sender offen. Sie müssen wissen, dass wir noch hier sind.', reply: 'Sie sehen die Laternen am Kai. Wieder eine Stimme mehr auf unserer Frequenz.' },
];

export function operationPlan(wave) {
  const call = calls[wave - 1] || continuingCalls[(wave - 1) % 3], kind = ['relay', 'salvage', 'hold'][(wave - 1) % 3];
  const east = Math.floor((wave - 1) / 3) % 2 === 1;
  const relayCount = kind === 'relay' && wave >= 16 ? 2 : 1;
  return { ...call, kind, reward: 6 + Math.floor(wave / 3) + (relayCount - 1) * 4, progress: 0, complete: false, relayCount, linked: 0,
    x: kind === 'hold' ? 560 : east ? 855 : 265, floor: kind === 'hold' ? 380 : 480,
    duration: kind === 'hold' ? 8 : 2.5,
    capsules: kind === 'salvage' ? [{ x: 170, y: 553 }, { x: 290, y: 453 }, { x: 850, y: 453 }].map(p => ({ ...p, collected: false })) : [] };
}
export function operationTarget(job) {
  const capsule = job.capsules.find(c => !c.collected);
  return capsule || { x: job.x, y: job.floor - 28 };
}
export function operationInRange(game) {
  const job = game.endless?.operation, p = game.player;
  return job && !job.complete && job.kind !== 'salvage'
    && Math.abs(p.x + p.w / 2 - job.x) < 65 && Math.abs(p.y + p.h - job.floor) < 35;
}
export function operationInstruction(job) {
  if (job.complete) return 'Boot erreicht · +' + job.reward + ' Münzen nach der Welle';
  if (job.kind === 'salvage') return 'Datenkapseln bergen · ' + job.capsules.filter(c => c.collected).length + '/3';
  return (job.kind === 'hold' ? 'Sendefenster halten' : job.relayCount > 1 ? 'Relais koppeln · ' + job.linked + '/' + job.relayCount : 'Relais abstimmen') + ' · E halten · ' + Math.floor(job.progress / job.duration * 100) + '%';
}
export function pulseStats(game) {
  const level = game.endless.research.pulse;
  return { charges: 1 + Math.floor(level / 2), radius: 210 + level * 45, stun: 2 + level * .35 };
}
export function triggerPulse(game) {
  const state = game.endless;
  if (!state || game.phase !== 'playing' || !state.wave || state.pulseCharges <= 0 || state.pulseCooldown > 0) return false;
  const stats = pulseStats(game), x = game.player.x + game.player.w / 2, y = game.player.y + game.player.h / 2;
  state.pulseCharges--; state.pulseCooldown = 1;
  state.pulse = { x, y, radius: stats.radius, at: game.time };
  game.bullets = game.bullets.filter(b => !b.enemy || Math.hypot(b.x - x, b.y - y) > stats.radius);
  for (const enemy of game.enemies) {
    if (enemy.hp <= 0 || game.time < enemy.spawnAt || Math.hypot(enemy.x + enemy.w / 2 - x, enemy.y + enemy.h / 2 - y) > stats.radius) continue;
    enemy.stun = stats.stun; enemy.warning = 0; enemy.lunge = 0; enemy.cooldown = Math.max(enemy.cooldown, .7);
    if (enemy.kind === 'jammer') enemy.jamTime = 0;
    enemy.exposed = Math.max(enemy.exposed, stats.stun + .6);
  }
  game.events.push({ type: 'pulse', x, y });
  return true;
}
export function updateOperation(game, input, dt) {
  const state = game.endless, job = state.operation;
  state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);
  if (input.pulsePressed) triggerPulse(game);
  if (!job || job.complete) return;
  if (job.kind === 'salvage') {
    const p = game.player;
    for (const capsule of job.capsules) {
      if (!capsule.collected && Math.hypot(capsule.x - p.x - p.w / 2, capsule.y - p.y - p.h / 2) < 34) {
        capsule.collected = true; game.events.push({ type: 'cell', x: capsule.x, y: capsule.y });
      }
    }
    job.complete = job.capsules.every(c => c.collected);
  } else {
    if (input.interactHeld && operationInRange(game)) job.progress = Math.min(job.duration, job.progress + dt);
    else if (job.kind === 'hold') job.progress = Math.max(0, job.progress - dt * .5);
    if (job.progress >= job.duration) {
      if (job.kind === 'relay') job.linked++;
      job.complete = job.kind !== 'relay' || job.linked === job.relayCount;
      if (!job.complete) {
        job.x = 1120 - job.x; job.progress = 0;
        game.notice = { text: 'ERSTES RELAIS GEKOPPELT · Jetzt zum ' + (job.x < 560 ? 'Westrelais' : 'Ostrelais') + '.', until: game.time + 4 };
        game.events.push({ type: 'repair', x: 1120 - job.x, y: job.floor - 28 });
      }
    }
  }
  if (!job.complete) return;
  state.rescued++;
  state.arrivalAt = game.time;
  game.notice = { text: 'FUNKVERBINDUNG GESICHERT · Ein weiteres Boot findet zur Insel.', until: game.time + 4 };
  transmit(game, job.boat, job.reply);
  game.events.push({ type: 'rescue', x: job.x, y: job.floor - 30 });
}

const milestones = new Map([
  [0, ['MIRA', 'Grüne Funkaufträge bringen Boote nach Hause und zusätzliche Münzen. C löst deinen EMP aus: Geschosse weg, Maschinen still. Jede Welle lädt ihn neu.']],
  [3, ['ILA', 'Am Kai hängen jetzt Decken zwischen den Laternen. Die Kinder geben jedem ankommenden Boot einen Namen. Aus der Insel wird ein Ort, an dem man bleiben kann.']],
  [4, ['ECHO', 'Ein Leitwächter ist unterwegs. Er verriegelt seine Panzerung und öffnet den Kern nach jedem Angriff. Ein EMP oder Railgeschoss durchbricht seinen Schutz. Springe über die Bodenwelle.']],
  [5, ['MIRA', 'Ein Baukern und der Plan für einen Abfangturm. Er schützt vor Geschossen, aber du gibst dafür einen kämpfenden Turm auf. Der Kern verbessert spezialisierte Türme oder dämpft Treffer auf eine Barrikade, jeweils ab Baustufe drei. Draußen begleiten jetzt Schweißerdrohnen die Maschinen.']],
  [7, ['ECHO', 'Ein Störsignal nähert sich. Violette Drohnen können unsere Geschütze blockieren. Deine Waffe funktioniert weiter. Ein EMP unterbricht auch ihre Störsender.']],
  [10, ['NOA', 'Vor zwei Tagen wollte ich nur meine Schwester finden. Jetzt kenne ich die Namen der Boote. Aus dem zweiten Leitwächter haben wir eine Sprungspule geborgen: Der Induktionsturm kann ganze Gruppen treffen. Die Sucherdrohnen lernen unsere Wege. Wir lernen ihre.']],
  [15, ['MIRA', 'Auf dem Festland steht eine zweite Station. Relaisaufträge führen dich jetzt nacheinander auf beide Seitenplattformen; die zweite Verbindung bringt vier zusätzliche Münzen. Und die Maschinen erhöhen den Druck: Alarmstufe zwei, doppelter Gegnerschaden. Prüfe deine Stellung.']],
  [17, ['ECHO', 'Schwere Brecher am Westdamm. Sie rollen direkt auf unsere Barrikaden zu und zünden ihre Ladung. V oder Rechtsklick markiert ein Ziel für alle Geschütze. EMP unterbricht die Zündung.']],
  [20, ['ILA', 'Im Gartenhaus treiben die ersten Samen aus. Ja, die aus dem Archiv. Morgen ist zum ersten Mal kein Versprechen mehr. Es ist ein Plan.']],
  [24, ['ECHO', 'Eine Bastion nähert sich. Sie visiert Bauten: Ein Turm fällt vier Sekunden aus, eine Mauer nimmt schweren Schaden. Während sie zielt, öffnet sich ihr Kern. Fülle den grünen Trefferbalken oder unterbrich sie mit EMP. Deine Waffe bleibt verfügbar.']],
  [25, ['ECHO', 'Neue Nachricht aufgezeichnet: Hier ist die Inselstation Nord. Wenn du das hörst, bist du nicht allein. Wir lassen das Licht an.']],
  [27, ['MIRA', 'Die Maschinen kommen jetzt als Störkonvoi: Schweißer halten die Begleiter am Leben, Störer legen Geschütze still, Brecher suchen die Mauern. Markiere zuerst die Unterstützer mit V und halte einen EMP für den Durchbruch bereit. Solche Konvois kommen künftig jede zehnte Welle wieder.']],
  [30, ['MIRA', 'Die erste Wache ist geschafft. Hinter uns wird aus dem Schutzraum eine Siedlung. Du kannst im Startmenü zu dieser Wellenpause zurückkehren. Wenn du weiterkämpfst: Ab jetzt gilt Alarmstufe drei. Wir halten die Route gemeinsam offen.']],
  [34, ['ECHO', 'Die Bastion folgt dem alten Räumungssignal zum Nordkai. Diese Maschinen halten ein zerstörtes Gebiet leer, während wir es wieder bewohnbar machen. Markiere ihren offenen Kern mit V, sobald sie einen Bauplatz visiert.']],
  [40, ['ILA', 'Die Kinder haben auf ihrer Karte Schule geschrieben. Nicht Schutzraum. Der Staub ist noch da. Die Maschinen auch. Aber wir benennen diesen Ort inzwischen nach dem, was wir hier tun.']],
  [45, ['MIRA', 'Die drei Buchten antworten einander. Unsere Route bleibt offen, auch wenn eine Stellung ausfällt. Nächste Welle: Alarmstufe vier. Ich sage dir, wie gefährlich es wird. Und ich bleibe am Funk, solange du weitermachst.']],
  [50, ['NOA', 'Der fünfzigste Funkruf kommt heute nicht mehr von uns. Eine Werkstatt auf dem Festland hat ihr eigenes Relais gebaut und fragt, welche Teile wir brauchen. Ich dachte, wir würden nur um Hilfe bitten. Jetzt planen wir gemeinsam.']],
  [60, ['ECHO', 'Drei Stationen, zwei Fahrrinnen, ein durchgehender Kanal. Wenn der Nordkai ausfällt, leiten die anderen Buchten die Boote weiter. Das Netz gehört jetzt allen, die es benutzen. Ab der nächsten Welle steigt der Gegnerschaden auf Alarmstufe fünf.']],
  [75, ['MIRA', 'Die Maschinen senden noch immer das alte Räumungssignal. Aber darunter höre ich inzwischen Antworten aus allen drei Buchten. Ihre Warnung ist nicht verschwunden. Sie bestimmt nur nicht mehr allein, was wir tun. Ab Welle 76 steigt der Gegnerschaden auf Alarmstufe sechs.']],
  [100, ['NOA', 'Hundert Wachen. Ich habe aufgehört, sie zu zählen. Am Kai hängt jetzt eine Tafel mit Namen: die Menschen, die ankamen, und die, die sie hergebracht haben. Heute steht dort auch mein Name. Ich bin nicht mehr auf der Suche nach einem Zuhause.']],
]);
export function nightwatchTransmission(wave) {
  return milestones.get(wave);
}
