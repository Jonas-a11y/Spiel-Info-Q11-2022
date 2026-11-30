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

export function fieldHint(game) {
  if (game.level.chapter !== 1) return null;
  const p = game.player;
  if (p.x < 370 && !game.stations[0].active) return ['A / D', 'Laufen · Folge dem Signal nach rechts'];
  if (p.x < 850 && !game.stations[0].active) return ['LEER', 'Springen · Für hohe Sprünge gedrückt halten'];
  if (p.x < 1530 && game.stations[0].active) return p.reload > 0
    ? ['R', 'Trommel lädt · Du kannst weiter ausweichen']
    : ['MAUS / F', 'Schießen · R lädt die vier Kammern nach'];
  if (p.x >= 1530 && p.x < 1920) return ['Q', 'Ausweichen, sobald die gelbe Ziellinie steht'];
  return null;
}
