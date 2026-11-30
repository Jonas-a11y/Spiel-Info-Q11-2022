import { chapters } from './level.mjs';
import { createGame, respawn, exitReady, updateLifts } from './world.mjs';
import { modules, weapons } from './arsenal.mjs';
import { rebuildTerrain } from './interactions.mjs';

export const campaignSaveKey = 'flucht-campaign-checkpoint';
const count = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const range = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const flags = (saved, target, field) => {
  if (!Array.isArray(saved) || saved.length !== target.length || saved.some(value => typeof value !== 'boolean')) throw new Error('Ungültige Fundstücke.');
  target.forEach((item, index) => { item[field] = saved[index]; });
};

export function checkpointName(game) {
  return game.phase === 'complete' ? 'Kapitel abgeschlossen'
    : game.stations.find(station => station.active && Math.abs(station.x - game.player.w / 2 - game.checkpoint.x) < .01)?.name || 'Kapitelanfang';
}

export function encodeCampaign(game) {
  return JSON.stringify({ version: 1, chapter: game.level.chapter, complete: game.phase === 'complete',
    time: game.time, deaths: game.deaths, collected: game.collected, inventory: game.inventory,
    checkpoint: game.stations.findIndex(station => station.active && Math.abs(station.x - game.player.w / 2 - game.checkpoint.x) < .01),
    stations: game.stations.map(({ active, started, progress, waves, x, bearing }) => ({ active, started, progress, waves, x, bearing })),
    devices: game.devices.map(device => ({ active: device.active, progress: device.progress, activatedAt: device.activatedAt ?? null,
      roll: device.roll || 0, sold: device.sold || [] })),
    enemies: game.enemies.slice(0, game.level.enemies.length).map(enemy => enemy.hp),
    reinforcements: game.enemies.slice(game.level.enemies.length).map(enemy => ({ x: enemy.homeX, floor: enemy.floor, hp: enemy.hp })),
    coins: game.coins.map(({ x, y, collected }) => ({ x, y, collected })),
    medkits: game.medkits.map(item => item.collected), cells: game.cells.map(item => item.collected), carried: game.carried,
    clues: game.clues.map(item => item.found), radioIndex: game.radioIndex, journal: game.journal,
    breach: game.breach ? { at: game.breach.at, opened: game.breach.opened } : null });
}

export function decodeCampaign(text) {
  try {
    if (typeof text !== 'string' || text.length > 200000) return null;
    const saved = JSON.parse(text), level = chapters.find(level => level.chapter === saved.chapter), inv = saved.inventory;
    if (saved.version !== 1 || !level || typeof saved.complete !== 'boolean' || !range(saved.time, 0, 1e9)
      || !count(saved.deaths) || !count(saved.collected) || !count(inv.coins)
      || !modules.every(item => count(inv[item.id], item.max))
      || !weapons.every(item => count(inv.weapons[item.id], 3)) || inv.weapons.revolver < 1
      || !weapons.some(item => item.id === inv.weapon && inv.weapons[item.id] > 0)
      || typeof inv.rescued !== 'boolean' || typeof inv.truth !== 'boolean') return null;
    const inventory = { coins: inv.coins, weapon: inv.weapon, rescued: inv.rescued, truth: inv.truth,
      weapons: Object.fromEntries(weapons.map(item => [item.id, inv.weapons[item.id]])),
      ...Object.fromEntries(modules.map(item => [item.id, inv[item.id]])) };
    const game = createGame(level, inventory);
    game.time = saved.time; game.deaths = saved.deaths; game.collected = saved.collected;
    if (!Array.isArray(saved.stations) || saved.stations.length !== game.stations.length) return null;
    for (const [index, item] of saved.stations.entries()) {
      const station = game.stations[index], escort = station.kind === 'escort';
      if (typeof item.active !== 'boolean' || typeof item.started !== 'boolean' || !count(item.waves, station.kind === 'defend' ? 2 : 0)
        || !range(item.progress, 0, escort ? 1 : station.duration || 0) || !range(item.bearing, -.8, .8)
        || !range(item.x, station.originX, escort ? station.endX : station.originX)) return null;
      Object.assign(station, { active: item.active, started: item.started, progress: item.progress, waves: item.waves, x: item.x, bearing: item.bearing });
    }
    if (!Number.isInteger(saved.checkpoint) || saved.checkpoint < -1 || saved.checkpoint >= game.stations.length) return null;
    if (saved.checkpoint >= 0) {
      const station = game.stations[saved.checkpoint];
      if (!station.active) return null;
      game.checkpoint = { x: station.x - game.player.w / 2, y: station.floor - game.player.h };
    }
    if (!Array.isArray(saved.devices) || saved.devices.length !== game.devices.length) return null;
    for (const [index, item] of saved.devices.entries()) {
      const device = game.devices[index];
      if (typeof item.active !== 'boolean' || !range(item.progress, 0, device.duration || 0)
        || (item.activatedAt !== null && !range(item.activatedAt, 0, saved.time))
        || (item.active && item.activatedAt === null) || !count(item.roll)
        || !Array.isArray(item.sold) || item.sold.length > 3 || !item.sold.every(id => modules.some(m => m.id === id))) return null;
      Object.assign(device, { active: item.active, progress: item.progress, roll: item.roll, sold: [...item.sold] });
      if (item.activatedAt !== null) device.activatedAt = item.activatedAt;
    }
    if (!Array.isArray(saved.enemies) || saved.enemies.length !== game.enemies.length
      || !saved.enemies.every((hp, index) => range(hp, 0, game.enemies[index].maxHp))) return null;
    game.enemies.forEach((enemy, index) => { enemy.hp = saved.enemies[index]; });
    const allowed = game.stations.flatMap(station => Array.from({ length: station.waves }, () =>
      station.droneSpawns || [-1, 1].map(side => ({ x: station.x + side * 160, floor: station.floor - 85 }))).flat());
    if (!Array.isArray(saved.reinforcements) || saved.reinforcements.length !== allowed.length) return null;
    const reinforcements = saved.reinforcements.map(enemy => {
      const at = allowed.findIndex(spawn => spawn.x === enemy.x && spawn.floor === enemy.floor);
      if (at < 0 || !range(enemy.hp, 0, 2)) throw new Error('Ungültige Verstärkung.');
      const spawn = allowed.splice(at, 1)[0];
      return { ...spawn, kind: 'drone', hp: 2, interval: 2.2 };
    });
    const restored = createGame({ ...level, enemies: reinforcements }).enemies;
    restored.forEach((enemy, index) => { enemy.hp = saved.reinforcements[index].hp; });
    game.enemies.push(...restored);
    if (!Array.isArray(saved.coins) || saved.coins.length < level.coins.length || saved.coins.length > level.coins.length + game.enemies.length
      || !saved.coins.every(coin => range(coin.x, 0, level.width) && range(coin.y, -100, level.height + 100) && typeof coin.collected === 'boolean')) return null;
    game.coins = saved.coins.map(({ x, y, collected }) => ({ x, y, collected }));
    flags(saved.medkits, game.medkits, 'collected'); flags(saved.cells, game.cells, 'collected'); flags(saved.clues, game.clues, 'found');
    const usedCells = game.stations.filter(station => station.kind === 'cell' && station.active).length;
    if (!count(saved.carried, game.cells.length) || saved.carried !== saved.cells.filter(Boolean).length - usedCells) return null;
    game.carried = saved.carried;
    if (!count(saved.radioIndex, level.radio?.length || 0) || !Array.isArray(saved.journal) || saved.journal.length > 40
      || !saved.journal.every(entry => typeof entry.speaker === 'string' && entry.speaker.length < 100 && typeof entry.text === 'string' && entry.text.length < 2000)) return null;
    game.radioIndex = saved.radioIndex; game.journal = saved.journal.map(({ speaker, text }) => ({ speaker, text }));
    if (saved.breach !== null) {
      if (!level.breach || !range(saved.breach.at, 0, saved.time) || typeof saved.breach.opened !== 'boolean') return null;
      game.breach = { at: saved.breach.at, opened: saved.breach.opened };
    }
    rebuildTerrain(game); respawn(game); updateLifts(game);
    if (saved.complete && !exitReady(game)) return null;
    game.phase = saved.complete ? 'complete' : 'paused'; game.notice = null;
    return game;
  } catch { return null; }
}
