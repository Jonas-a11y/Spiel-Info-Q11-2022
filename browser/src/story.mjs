export function transmit(game, speaker, text) {
  game.radioQueue.push({ speaker, text });
  game.journal.push({ speaker, text });
  if (game.journal.length > 40) game.journal.shift();
}
export function updateRadio(game) {
  if ((!game.radio || game.radio.until <= game.time) && game.radioQueue.length) {
    const message = game.radioQueue.shift();
    game.radio = { ...message, until: game.time + Math.max(6, message.text.length / 18) };
    game.events.push({ type: 'radio' });
  }
}
export const story = [
  { place: '03:17 UHR / INDUSTRIEBEZIRK', subtitle: 'Eine Stimme im Rauschen.',
    mission: 'Echo verspricht einen Weg zu Mira. Verbinde die drei Stationen, damit sich das Osttor öffnet.',
    intro: [
      ['NOA', 'Seit dem Beben brennt Block 7. Die Kühlung ist ausgefallen, der Reaktor zerfällt. Drei Nächte im Schutzraum. Keine Nachricht von Mira. Bis heute ihr alter Empfänger wieder gesprochen hat.'],
      ['ECHO', 'Hier ist Echo. Wenn du das hörst, ist noch Zeit. Verbinde die drei Stationen am Osttor. Ich zeige dir den Weg zu Mira.'],
      ['NOA', 'Es ist ihre Stimme. Aber sie nennt mich nicht beim Namen. Draußen laufen noch die alten Wachsysteme. Sie wissen nicht, dass niemand mehr Befehle gibt.'],
    ],
    endTitle: 'Hinter der Mauer.',
    endText: 'Das Osttor gibt nach. Auf Miras Frequenz erscheinen Koordinaten: ein Baumhaus jenseits der Ruinen. Zum ersten Mal seit drei Tagen hat Noa eine Spur.',
  },
  { place: '04:06 UHR / VERLASSENE WOHNVIERTEL', subtitle: 'Manche Stimmen bleiben.',
    mission: 'Folge Miras alter Leitung zum Baumhaus. Die Aufnahme weist den Weg; persönliche Spuren erzählen, wer hier war.',
    intro: [
      ['NOA', 'Kein Motor. Kein Licht. Nur Asche auf den Straßen. Mira sagte früher: Wenn die Stadt zu laut wird, treffen wir uns im Baumhaus. Jetzt ist sie still.'],
      ['ECHO', 'Hier ist Echo. Wenn du das hörst, ist noch Zeit. Folge der Leitung durch die Ruinen.'],
      ['NOA', 'Derselbe Satz. Dieselbe Pause. Echo … hörst du mich überhaupt?'],
    ],
    endTitle: 'Kein Gespräch. Eine Spur.',
    endText: 'Im Baumhaus liegt Miras Schal. Das Relais antwortet mit einem Zeitstempel von vor drei Tagen. Ihr Weg führte über den stillgelegten Güterbahnhof: durch die Versorgungstunnel zum Notfallarchiv von Block 7.',
  },
  { place: '04:16 UHR / GÜTERBAHNHOF', subtitle: 'Eine Karte braucht einen Weg.',
    mission: 'Bringe Miras Tunnelkarte zur Weiche. Der Archivwagen wartet auf dich, wenn du seine Nähe verlässt. Die Zelle liegt oben auf dem Wagendach.',
    intro: [['NOA', 'Das Baumhaus hat mich zu den Gleisen geführt. Mira hat ihre Tunnelkarte im Archivwagen gespeichert. Seine Batterie hält nur, wenn mein Empfänger ihn begleitet.'],
      ['ECHO', 'Stellwerk aktivieren. Archivwagen eskortieren. Tunnelweiche mit einer Energiezelle versorgen.'],
      ['NOA', 'Drei Aufgaben. Erst die Zelle vom Wagendach, dann bringe ich ihre Karte sicher ans andere Ende.']],
    endTitle: 'Unter die Stadt.', endText: 'Der Archivwagen erreicht die Weiche. Auf der Karte leuchten Schutzräume, die seit dem Beben nicht geantwortet haben. Noa steigt hinab. Vielleicht führt Miras Spur nicht nur zu ihrer Schwester.' },
  { place: '04:24 UHR / UNTER DER STADT', subtitle: 'Drei Schläge gegen eine Tür.',
    mission: 'Entwässere den Tunnel und gleiche den Schleusendruck aus. Hinter einer Tür wartet jemand auf eine Antwort. Du entscheidest, ob du den Umweg nimmst.',
    intro: [
      ['NOA', 'Miras Markierungen enden an einem Tunnel. Hinter der Schleuse steht Wasser. Über den alten Münzautomaten hat jemand WERKSTATT geschrieben. Die Marken sind hier unten mehr wert als Geld.'],
      ['ECHO', 'Evakuierungsweg C. Druckausgleich nur von außen. Schutzräume verriegelt. Keine Rückmeldung.'],
      ['NOA', 'Keine Rückmeldung heißt nicht, dass niemand mehr lebt. Ich brauche Licht. Und ich werde an jede Tür klopfen.'],
    ],
    endTitle: 'Die Menschen hinter dem Signal.',
    endText: 'Der Wartungsschacht führt zu Block 7. Auf dem Empfänger bleibt Ilas Notruf. Mira hat die Tunnel nicht aufgegeben; sie hat Menschen vor der Druckwelle geschützt. Noa muss herausfinden, welchen Preis sie dafür bezahlt hat.',
  },
  { place: '04:36 UHR / VERSORGUNGSGARTEN', subtitle: 'Was nach dieser Nacht bleibt.',
    mission: 'Drei Filter sichern den Weg zum Labor. Halte E an jedem Filter. Das Saatgutarchiv auf der oberen Route bewahrt etwas für den Morgen.',
    intro: [['NOA', 'Zwischen den Tunneln und dem Labor liegt der alte Versorgungsgarten. Die Scheiben sind gesprungen. Durch die Filter zieht radioaktiver Staub.'],
      ['ECHO', 'Drei getrennte Kreisläufe. Luftwäsche, Saatgutkühlung, Laborbelüftung. Die Filter müssen von Hand wiederhergestellt werden.'],
      ['NOA', 'Mira hat hier Vorräte für die Boote gesammelt. Ich lasse nicht zu, dass alles verdirbt, bevor es jemand abholen kann.']],
    endTitle: 'Ein Anfang in einer Kiste.', endText: 'Die Filter laufen. Ein Teil der Pflanzen wird die Nacht überstehen. Noa versteht langsam, warum Mira geblieben ist: Sie hat nicht nur einen Fluchtweg geplant, sondern das Leben danach. Hinter der Laborschleuse wartet ihre letzte Aufzeichnung.' },
  { place: '04:42 UHR / BLOCK 7 · WARTUNGSTRAKT', subtitle: 'Die Hülle hält nicht mehr.',
    mission: 'Lade Miras Sendecode aus dem Funkarchiv. Im oberen Labor liegt die Wahrheit über den Flutungsbefehl. Nach dem Hüllenbruch führen die Wartungsstege zum Ausgang.',
    intro: [
      ['NOA', 'Hinter der Scheibe reißt die Reaktorhülle weiter auf. Radioaktiver Staub kommt durch die Lüftung. Mira hat hier die Evakuierung koordiniert. Ihr Archiv läuft noch auf Notstrom.'],
      ['ECHO', 'Wiederholer ECHO. Letzte Speicherung: vor 72 Stunden. Empfänger: Noa.'],
      ['NOA', 'Sie hat mir etwas hinterlassen. Aber nicht nur einen Fluchtweg. Im oberen Labor liegen die Schichtprotokolle. Ich will wissen, warum sie geblieben ist.'],
    ],
    endTitle: 'Eine Nachricht an den Morgen.',
    endText: 'Block 7 lässt sich nicht mehr retten. Der Wind dreht die Wolke zur Stadt. Miras Sendecode öffnet einen letzten Kanal zur Nordstern. Sie blieb am Boot, weil sie ihren Platz erst nehmen wollte, wenn der letzte Schutzraum geantwortet hat. Jetzt muss Noa das Leuchtfeuer erreichen.',
  },
  { place: '05:08 UHR / STURMDEICH', subtitle: 'Zwischen Wasser und Staub.',
    mission: 'Versorge das Sperrwerk und öffne das Entlastungsventil. Die trockene Hafenstraße ist auch der Fluchtweg für die Menschen hinter dir.',
    intro: [['NOA', 'Der Reaktor liegt hinter mir. Vor mir steigt das Meer gegen die Hafenstraße. Auf dem Deich suchen Belagerungsgeschütze noch immer nach Eindringlingen.'],
      ['ECHO', 'Flutwarnung einschalten. Das Sperrwerk braucht eine Zelle. Danach Druck am Entlastungsventil ableiten.'],
      ['NOA', 'Wenn der Weg trocken bleibt, schaffen es auch die anderen zum Anleger. Erst dann gehe ich zum Leuchtturm.']],
    endTitle: 'Eine echte Antwort.', endText: 'Die Hafenstraße bleibt offen. Im Seenotkanal antwortet die Nordstern. Mira ist an Bord. Zum ersten Mal folgt Noa keiner alten Aufnahme mehr. Jetzt fehlt nur noch das Licht, das das Boot zum Anleger führt.' },
  { place: '05:28 UHR / KAP NORDLICHT', subtitle: 'Noch einmal Licht.',
    mission: 'Senke die Hafenbrücke und versorge den Turm. Oben muss der Suchstrahl den grünen Sektor treffen: Dann E halten, bis die Nordstern dich sieht.',
    intro: [
      ['KÜSTENWACHE', 'Nordstern an Land. Die Strömung treibt uns ab. Richtet den Suchstrahl auf unseren Sektor und haltet ihn dort. Dann finden wir den Anleger.'],
      ['NOA', 'Hinter uns brennt der Reaktor. Die Staubwolke erreicht die Küste. Echo hat Energie für eine letzte Übertragung. Wenn ich die Linse erreiche, finden die Boote den Anleger.'],
      ['ECHO', 'Du bist nicht allein.'],
    ],
    endTitle: 'Diesmal bin ich es.',
    endText: 'Das Leuchtfeuer durchschneidet den Staub. Echo verstummt. Dann eine neue Stimme: „Noa? Hier ist Mira. Diesmal bin ich es.“ Die Nordstern dreht zum Anleger. Hinter ihnen bleibt die verseuchte Stadt. Vor ihnen liegt offenes Wasser. Sie haben den Morgen erreicht.',
  },
];

export function chapterEnding(game) {
  let text = game.level.story.endText;
  if (game.level.theme === 'tunnels' && game.inventory.rescued) {
    text = 'Ila führt die beiden Kinder über den freigegebenen Versorgungsweg zur Küste. Bevor sie geht, drückt sie Noa Miras Dienstmarke in die Hand. „Sie hat uns nicht vergessen.“ Der Wartungsschacht zu Block 7 steht offen.';
  }
  if (game.level.finale) {
    text += game.inventory.rescued
      ? ' Am Anleger warten Ila und die Kinder. Mira zählt sie durch, dann umarmt sie Noa. Diesmal fehlt niemand aus dem Schutzraum.'
      : ' Mira fragt nach dem Schutzraum. Noa kann ihr keine Antwort geben. Sein Kanal bleibt auf dem Empfänger offen.';
    if (game.inventory.truth) text += ' Das Schichtprotokoll ist gerettet. Die Welt draußen wird erfahren, weshalb Mira den Flutungsbefehl verweigerte.';
  }
  return text;
}

export function nightwatchArrival(inventory) {
  const rescue = inventory.rescued
    ? 'Ila und die Kinder sind dank dir hier. In der alten Werfthalle richten sie den ersten warmen Schlafplatz ein.'
    : 'Die Nordstern hat nach deiner Flucht noch einmal am Schutzraum angelegt. Ila und die Kinder sind jetzt bei uns. Ihr Kanal war lange still.';
  const record = inventory.truth
    ? 'Dein Schichtprotokoll ist im Senderarchiv gesichert. Wenn die nächsten Stationen antworten, senden wir es weiter.'
    : 'Was im Reaktor befohlen wurde, bleibt ohne das Schichtprotokoll offen. Wir bewahren jede neue Nachricht.';
  return rescue + ' ' + record;
}
