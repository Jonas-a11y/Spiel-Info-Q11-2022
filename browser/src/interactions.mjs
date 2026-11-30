import { prepareShop } from './arsenal.mjs';

export function nearbyDevice(game) {
  const p = game.player;
  return game.devices.find(device => Math.abs(p.x + p.w / 2 - device.x) < 48
    && Math.abs(p.y + p.h - device.floor) < 45);
}

export function rebuildTerrain(game) {
  game.terrain = [...game.level.terrain, ...game.lifts, ...game.devices.flatMap(device =>
    device.gate && !device.active ? [device.gate] : device.bridge && device.active ? [device.bridge] : [])];
}

export function useDevice(game, input, dt) {
  const device = nearbyDevice(game);
  if (!device || device.active) return;
  if (device.kind === 'workshop') {
    if (input.interactPressed) { prepareShop(game, device); }
    return;
  }
  if (!(input.interactHeld || input.interactPressed)) return;
  device.progress = Math.min(device.duration, device.progress + dt);
  if (device.progress < device.duration) return;
  device.active = true;
  device.activatedAt = game.time;
  if (device.kind === 'cache') game.inventory.coins += device.reward;
  if (device.kind === 'rescue') {
    game.inventory.rescued = true;
    game.inventory.coins += 3;
  }
  rebuildTerrain(game);
  game.events.push({ type: 'station', x: device.x, y: device.floor - 30 });
  game.notice = { text: device.done, until: game.time + 4 };
  if (device.message) {
    const message = { speaker: device.speaker || 'NOA', text: device.message };
    game.radioQueue.push(message); game.journal.push(message);
  }
}

export function deviceHint(device) {
  if (device.kind === 'workshop') return 'Werkstatt öffnen · Münzen ausgeben';
  if (device.active) return device.done;
  const action = { valve: 'Ventil drehen', winch: 'Brücke absenken', rescue: 'Schutzraum öffnen', cache: 'Vorrat bergen' }[device.kind];
  return 'E halten · ' + action + (device.progress ? ' · ' + Math.floor(device.progress / device.duration * 100) + ' %' : '');
}
