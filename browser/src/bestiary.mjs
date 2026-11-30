const notes = [
  ['soldier', 'Wachposten', 'Kündigt seine Schüsse mit einer Ziellinie an. Ducke dich unter waagerechten Schüssen oder wechsle in der Feuerpause die Position.'],
  ['turret', 'Wachgeschütz', 'Bleibt an seiner Position. Nutze Deckung und seine Feuerpause. Große Wächter verschießen bei halber Energie breitere Salven.'],
  ['drone', 'Drohne', 'Schwebt über dem Gelände. Ziele nach oben und wechsle die Plattform, wenn seine Schusslinie den Boden versperrt.'],
  ['scout', 'Scout', 'Die helle Sensoreinheit feuert zwei leicht versetzte Geschosse. Weiche aus der gesamten Fächerbreite aus.'],
  ['runner', 'Läufer', 'Das rote Licht kündigt einen Ansturm an. Springe darüber oder nutze Q. Barrikaden halten ihn auf, bis er sie durchbrochen hat.'],
  ['shield', 'Schildträger', 'Frontale Treffer prallen ab. Schieße während seiner Feuerwarnung oder kurz danach; von hinten ist er immer verwundbar.'],
  ['spitter', 'Säurespucker', 'Seine Geschosse fliegen im Bogen und erhöhen die Kontamination. Filter helfen gegen Verseuchung, nicht gegen den eigentlichen Treffer.'],
  ['mortar', 'Belagerungsgeschütz', 'Markiert einen Einschlag und feuert eine Granate im Bogen. Verlasse die Markierung. Auch ein Treffer am Gelände löst die Explosion aus.'],
  ['mender', 'Schweißerdrohne', 'Repariert beschädigte Kampfmaschinen nach einer kurzen Vorbereitung. Schalte die goldene Drohne früh aus; andere Hilfsdrohnen und Wracks kann sie nicht reparieren.'],
  ['jammer', 'Störer', 'Das violette Feld legt nahe Geschütze drei Sekunden still. Deine Waffe funktioniert weiter. EMP unterbricht die Störung sofort.'],
  ['hunter', 'Sucherdrohne', 'Folgt Noa über den Plattformen und feuert angekündigte Dreifachsalven. Bleib in Bewegung; Luftabwehr-Priorität hilft deinen Geschützen.'],
  ['sapper', 'Brecher', 'Fährt auf Barrikaden zu und bleibt zum Zünden stehen. Verlasse den markierten Kreis oder zerstöre ihn. EMP setzt die Zündung zurück.'],
  ['warden', 'Leitwächter', 'Nach jedem Angriff öffnet sich der Kern. EMP öffnet ihn sofort; Rail durchdringt die Panzerung. Springe über Bodenwellen und verlasse Einschlagmarkierungen.'],
  ['bastion', 'Bastion', 'Visiert einen Bauplatz 2,4 Sekunden lang. Triff in dieser Zeit ihren offenen Kern, bis der grüne Balken voll ist, oder nutze EMP. Sonst blockiert sie den Turm vier Sekunden oder beschädigt die Barrikade. Ohne Bauten feuert sie Sperrfeuer.'],
];

export function encounterNotes(game) {
  return enemyNotes(new Set(game.enemies.map(enemy => enemy.kind)));
}
export function enemyNotes(kinds) {
  return notes.filter(([kind]) => kinds.has(kind)).map(([kind, name, advice]) => ({ kind, name, advice }));
}
