import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop, buyItem, equipWeapon } from '../src/arsenal.mjs';
import { selectContract } from '../src/nightwatch-conditions.mjs';

const advance = (game, seconds, input = {}) => { for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(game, input, 1 / 120); };
const target = (x, extra = {}) => ({ kind: 'mortar', x, floor: 500, hp: 10, interval: 100, ...extra });
function firingRange(tier, enemies, terrain = []) {
  return createGame({ chapter: 1, width: 1200, height: 600, spawn: { x: 60, y: 444 },
    terrain: [{ x: 0, y: 500, w: 1200, h: 100 }, ...terrain], stations: [], enemies, coins: [], medkits: [], exit: { x: 1100, floor: 500 } },
  { weapon: 'arc', weapons: { arc: tier } });
}
function fireOnce(game) {
  step(game, { shootHeld: true, aim: { x: 280, y: 474 } }, 1 / 120);
  advance(game, .4);
}
function weatherArena(wave) {
  const game = createGame(nightwatch); game.endless.wave = wave - 1; startWave(game);
  game.endless.spawnClock = 1000;
  return game;
}

test('the arc weapon chains across distinct nearby targets and its evolution doubles the jumps', () => {
  for (const [tier, hits] of [[1, 3], [3, 5]]) {
    const game = firingRange(tier, [260, 380, 500, 620, 740].map(x => target(x)));
    fireOnce(game);
    assert.equal(game.player.ammo, 2);
    assert.equal(game.enemies.filter(enemy => enemy.hp < 10).length, hits);
    assert.ok(game.enemies[0].hp < game.enemies[1].hp, 'secondary arcs deal less damage');
    assert.equal(new Set(game.enemies.slice(1, hits).map(enemy => enemy.hp)).size, 1, 'each secondary target takes the same damage once');
  }
});

test('arcs respect cover, frontal shields and spawn warnings; chain kills award each target once', () => {
  const cover = firingRange(3, [target(260), target(380)], [{ x: 335, y: 400, w: 20, h: 100 }]); fireOnce(cover);
  assert.equal(cover.enemies[1].hp, 10);
  const shield = firingRange(3, [target(260), target(380, { kind: 'shield' }), target(500)]); fireOnce(shield);
  assert.equal(shield.enemies[1].hp, 10); assert.equal(shield.enemies[2].hp, 10);
  const incoming = firingRange(3, [target(260), target(380, { spawnAt: 10 }), target(500)]); fireOnce(incoming);
  assert.equal(incoming.enemies[1].hp, 10); assert.equal(incoming.enemies[2].hp, 10);
  const kills = firingRange(3, [260, 380, 500].map(x => target(x, { hp: .5 }))); fireOnce(kills);
  assert.ok(kills.enemies.every(enemy => enemy.hp === 0)); assert.equal(kills.coins.length, 3);
});

test('the new weapon uses regular purchases, full reloads on switching and the existing evolution cap', () => {
  const game = createGame(nightwatch, { coins: 100 }); prepareShop(game, { x: 0 });
  assert.ok(buyItem(game, 'arc')); assert.equal(game.inventory.coins, 86); assert.equal(game.player.ammo, 0);
  buyItem(game, 'arc'); buyItem(game, 'arc'); assert.equal(game.inventory.coins, 40);
  assert.equal(buyItem(game, 'arc'), false);
  game.phase = 'playing'; advance(game, 1.9); assert.equal(game.player.ammo, 3);
  equipWeapon(game, 'revolver'); equipWeapon(game, 'arc'); advance(game, 1.5); assert.equal(game.player.ammo, 0);
  advance(game, .4); assert.equal(game.player.ammo, 3);
});

test('contracts unlock after three waves, affect combat and pay only once after surviving', () => {
  const game = createGame(nightwatch, { coins: 12 }); prepareShop(game, { x: 0 });
  assert.equal(selectContract(game, 'lure'), false);
  game.endless.wave = 3; game.endless.cleared = 3;
  assert.equal(selectContract(game, 'unknown'), false);
  assert.ok(selectContract(game, 'lure')); startWave(game); step(game, {}, 1 / 120);
  const regular = weatherArena(4); regular.endless.spawnClock = 0; step(regular, {}, 1 / 120);
  assert.ok(game.enemies[0].hp > regular.enemies[0].hp);
  assert.ok(game.endless.spawnClock < regular.endless.spawnClock);
  assert.equal(selectContract(game, 'steady'), false);
  assert.equal(game.endless.nextContract, 'steady');
  game.endless.spawnClock = 1000; game.player.invincible = 100; advance(game, 25);
  assert.ok(game.endless.overload); assert.equal(regular.endless.overload, false);
  game.endless.spawned = game.endless.total; game.enemies.forEach(enemy => { enemy.hp = 0; });
  step(game, {}, 1 / 120);
  assert.equal(game.phase, 'workshop'); assert.equal(game.endless.report.contractReward, 12);
  assert.equal(game.inventory.coins, 12 + 14 + 12);
  advance(game, 5); assert.equal(game.inventory.coins, 38);
  selectContract(game, 'silent'); startWave(game); assert.equal(game.endless.pulseCharges, 0);
  assert.equal(game.endless.plan.bonus, 8);
  startWave(game); assert.equal(game.endless.pulseCharges, 1);
});

test('floods warn first, contaminate only their marked access and recede before switching sides', () => {
  const game = weatherArena(6); Object.assign(game.player, { x: 100, y: 524 });
  advance(game, 6.1); assert.ok(game.endless.weather.tide); assert.equal(game.player.contamination, 0);
  advance(game, 2.2); assert.equal(game.player.contamination, 0);
  advance(game, 1.3); assert.ok(game.player.contamination > 15);
  Object.assign(game.player, { x: 500, y: 524 });
  const contamination = game.player.contamination; advance(game, 5);
  assert.equal(game.player.contamination, contamination); assert.equal(game.radiation.length, 0);
  advance(game, 10); assert.equal(game.endless.weather.tide.x, 700);
});

test('lightning locks a visible warning, can be dodged, and platforms shelter Noa', () => {
  for (const behavior of ['stay', 'dodge', 'shelter']) {
    const game = weatherArena(7); Object.assign(game.player, { x: behavior === 'shelter' ? 270 : 50, y: 524 });
    advance(game, 6.1); const strike = game.endless.weather.strike; assert.ok(strike); assert.equal(game.player.health, 7);
    const at = strike.at; game.phase = 'paused'; advance(game, 8); assert.equal(game.endless.weather.strike.at, at);
    game.phase = 'playing'; if (behavior === 'dodge') game.player.x = 470;
    advance(game, 1.8);
    assert.equal(game.player.health, behavior === 'stay' ? 6 : 7);
    advance(game, 1); assert.equal(game.endless.weather.strike, null);
  }
  const game = weatherArena(7); Object.assign(game.player, { x: 50, y: 524 });
  game.enemies = createGame({ ...nightwatch, enemies: [{ kind: 'mortar', x: 45, floor: 580, hp: 20, interval: 100 }] }).enemies;
  advance(game, 8); assert.equal(game.enemies[0].hp, 15, 'lightning can be used against machines');
});
