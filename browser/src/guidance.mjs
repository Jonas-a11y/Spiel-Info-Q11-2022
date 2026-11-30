import { uplinkInRange } from './world.mjs';
import { isSiegeBoss, siegeBossName } from './siege-boss.mjs';
import { operationTarget, operationInstruction } from './nightwatch-ops.mjs';

export function currentObjective(game) {
  if (game.endless) {
    const boss = game.enemies.find(e => e.hp > 0 && isSiegeBoss(e) && !(game.time < e.spawnAt));
    const target = boss || game.enemies.find(e => e.hp > 0);
    const remaining = game.endless.total - game.endless.spawned + game.enemies.filter(e => e.hp > 0).length;
    if (remaining === 0 && game.endless.plan?.rescueRequired && !game.endless.operation.complete) {
      return { ...operationTarget(game.endless.operation), label: 'FUNKZIEL', text: 'Gegner besiegt · ' + operationInstruction(game.endless.operation) };
    }
    return { x: target ? target.x + target.w / 2 : 560, y: target ? target.y + target.h / 2 : 540,
      label: boss ? siegeBossName(boss).toUpperCase() : 'WELLE ' + game.endless.wave, text: 'Welle ' + game.endless.wave + ' · ' + remaining + ' Gegner' };
  }
  const device = game.devices.find(device => device.required && !device.active && game.stations[device.afterStation].active);
  if (device) return { x: device.x, y: device.floor - 30, label: device.kind === 'winch' ? 'BRÜCKE' : 'VENTIL', text: device.name + ' · E halten' };
  const station = game.stations.find(item => !item.active);
  if (station) {
    if (station.kind === 'escort') return { x: station.x, y: station.floor - 40, label: 'WAGEN', text: station.started ? 'Archivwagen begleiten · ' + Math.floor(station.progress * 100) + '%' : 'Archivwagen starten' };
    if (station.kind === 'repair') return { x: station.x, y: station.floor - 40, label: 'FILTER', text: station.name + ' · E halten · ' + Math.floor(station.progress / station.duration * 100) + '%' };
    if (station.kind === 'beacon') return { x: station.x, y: station.floor - 40, label: 'LICHT', text: station.progress > 0
      ? 'Nordstern erfasst · E halten' : 'Suchstrahl auf die Nordstern richten' };
    if (station.kind === 'cell' && !game.carried) {
      const cell = game.cells.find(item => !item.collected);
      if (cell) return { ...cell, label: 'ZELLE', text: 'Energiezelle aufnehmen' };
    }
    const text = station.started
      ? uplinkInRange(game, station) ? 'Uplink ' + Math.floor(station.progress / station.duration * 100) + ' % · Position halten'
        : 'Uplink pausiert · Zum Terminal zurück'
      : station.name + (station.kind === 'cell' ? ' versorgen' : ' verbinden');
    return { x: station.x, y: station.floor - 40, label: '0' + (game.stations.indexOf(station) + 1), text };
  }
  const guardian = game.enemies.find(enemy => enemy.boss && enemy.hp > 0);
  if (guardian) return { x: guardian.x + guardian.w / 2, y: guardian.y + guardian.h / 2,
    label: 'WÄCHTER', text: 'Wächter ausschalten' };
  return { x: game.level.exit.x, y: game.level.exit.floor - 40, label: 'AUSGANG',
    text: game.level.exitName + ' erreichen' };
}

export function navigationPoints(game) {
  return [
    ...game.stations.map((station, index) => ({ id: 'station-' + index, group: 'required', symbol: '0' + (index + 1),
      name: station.name, x: station.x, y: station.floor - 40, done: station.active })),
    ...game.devices.map((device, index) => ({ id: 'device-' + index,
      group: device.required ? 'required' : device.kind === 'workshop' ? 'workshop' : 'optional',
      symbol: device.required ? 'E' : device.kind === 'workshop' ? 'W' : '◇',
      name: device.name || 'Werkstatt', x: device.x, y: device.floor - 30, done: device.active, trackable: !device.required,
      description: device.kind === 'rescue' ? 'Menschen aus dem Schutzraum befreien.'
        : device.kind === 'cache' ? 'Persönliche Spur · +' + device.reward + ' Münzen' : 'Ausrüstung entwickeln und Vorräte auffüllen.' })),
    ...game.clues.map((clue, index) => ({ id: 'clue-' + index, group: 'optional', symbol: '◇',
      name: clue.found ? clue.name : 'Persönliche Spur', x: clue.x, y: clue.floor - 30, done: clue.found, trackable: true,
      description: clue.found ? 'Im Funkprotokoll gesichert.' : 'Erfahre mehr über Miras Weg.' })),
    ...game.cells.map((cell, index) => ({ id: 'cell-' + index, group: 'cell', symbol: '▣', name: 'Energiezelle',
      x: cell.x, y: cell.y, done: cell.collected })),
    ...game.enemies.filter(enemy => enemy.boss).map((enemy, index) => ({ id: 'boss-' + index, group: 'required', symbol: '!',
      name: 'Wächter ausschalten', x: enemy.x + enemy.w / 2, y: enemy.y + enemy.h / 2, done: enemy.hp <= 0 })),
    { id: 'exit', group: 'exit', symbol: '→', name: game.level.exitName, x: game.level.exit.x, y: game.level.exit.floor - 40, done: false },
  ];
}

export function navigationObjective(game) {
  if (!game.endless && game.waypoint) {
    const point = navigationPoints(game).find(point => point.id === game.waypoint && point.trackable && !point.done);
    if (point) return { ...point, optional: true, label: point.group === 'workshop' ? 'WERKSTATT' : 'UMWEG', text: point.name };
  }
  return currentObjective(game);
}

export function fieldHint(game) {
  if (game.endless) return null;
  const p = game.player;
  if (game.breach?.opened && p.x > game.level.width - 1500) return ['LEER', 'Hüllenbruch · Die oberen Wartungsstege bleiben sicher'];
  const escort = game.stations.find(station => station.kind === 'escort' && station.started && !station.active);
  if (escort && (Math.abs(p.x - escort.x) >= 180 || Math.abs(p.y + p.h - escort.floor) >= 150)) return ['M', 'Der Archivwagen wartet · Standort auf der Karte prüfen'];
  const lift = game.lifts.find(lift => Math.abs(p.x + p.w / 2 - lift.x - lift.w / 2) < 130);
  if (lift) return game.stations[lift.poweredBy].active
    ? ['LEER', 'Auf den Aufzug steigen · Er fährt automatisch']
    : ['M', 'Aufzug ohne Strom · Zuerst die markierte Station verbinden'];
  if (p.contamination >= 60) return ['E', 'An verbundenen Stationen den Anzug dekontaminieren'];
  if (game.level.chapter !== 1) return null;
  if (p.x < 370 && !game.stations[0].active) return ['A / D', 'Laufen · Folge dem Signal nach rechts'];
  if (p.x < 850 && !game.stations[0].active) return ['LEER', 'Springen · Für hohe Sprünge gedrückt halten'];
  if (p.x < 1530 && game.stations[0].active) return p.reload > 0
    ? ['R', 'Nachladen läuft · Du kannst weiter ausweichen']
    : ['MAUS / F', 'Schießen · R lädt vorzeitig nach'];
  if (p.x >= 1530 && p.x < 1920) return ['Q', 'Ausweichen, sobald die gelbe Ziellinie steht'];
  return null;
}
