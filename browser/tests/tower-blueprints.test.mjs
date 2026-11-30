import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { buildDefense, specializeTower, upgradeCore } from '../src/defenses.mjs';
import { encodeNightwatch, decodeNightwatch } from '../src/nightwatch-save.mjs';

const advance = (game, seconds) => { for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(game, {}, 1 / 120); };
function workshop(wave = 10, enemies = []) {
  const game = createGame(nightwatch, { coins: 300 });
  game.endless.wave = wave - 1; startWave(game); game.endless.spawned = game.endless.total; step(game, {}, 1 / 120);
  game.enemies = createGame({ ...nightwatch, enemies }).enemies;
  for (let n = 0; n < 3; n++) buildDefense(game, 'west-tower');
  return game;
}
function combat(game, type) {
  assert.ok(specializeTower(game, 'west-tower', type));
  game.phase = 'playing'; game.endless.spawned = 0; game.endless.spawnClock = 1000;
  game.enemies.forEach(enemy => { enemy.cooldown = 100; });
  return game;
}
const bullet = (x, y, extra = {}) => ({ x, y, vx: 0, vy: 0, enemy: true, life: 10, damage: 1, ...extra });

test('blueprints unlock after their siege, spend coins and survive resuming with their core upgrades', () => {
  for (const [type, wave] of [['interceptor', 5], ['induction', 10]]) {
    const game = workshop(wave - 1), balance = game.inventory.coins;
    assert.equal(specializeTower(game, 'west-tower', type), false);
    assert.equal(game.inventory.coins, balance);
    game.endless.wave = wave - 1; startWave(game); game.endless.spawned = game.endless.total; step(game, {}, 1 / 120);
    assert.ok(specializeTower(game, 'west-tower', type));
    assert.ok(upgradeCore(game, 'west-tower'));
    const restored = decodeNightwatch(encodeNightwatch(game));
    assert.ok(restored);
    assert.equal(restored.inventory.coins, game.inventory.coins);
    assert.equal(restored.defenses[2].specialization, type);
    assert.equal(restored.defenses[2].core, 1);
  }
});

test('an interceptor protects against visible shots, prioritizes Noa and respects cover, range and its cooldown', () => {
  const game = combat(workshop(5, [{ kind: 'mortar', x: 280, floor: 480, hp: 20, interval: 100 }]), 'interceptor');
  const incoming = [bullet(420, 400), bullet(510, 440), bullet(300, 530), bullet(680, 446), bullet(340, 410, { enemy: false }), bullet(350, 568, { shockwave: true })];
  game.bullets = incoming;
  step(game, {}, 1 / 120);
  assert.ok(!game.bullets.includes(incoming[1]), 'the visible shot nearest Noa is intercepted first');
  assert.ok([0, 2, 3, 4, 5].every(i => game.bullets.includes(incoming[i])));
  advance(game, .5); assert.equal(game.enemies[0].hp, 20, 'an interceptor sacrifices attacks against machines');
  assert.ok(game.bullets.includes(incoming[0]), 'no second interception during cooldown');
  advance(game, .55); assert.ok(!game.bullets.includes(incoming[0]));
});

test('interceptor cores catch multiple shots; jamming and pausing suspend their protection', () => {
  const game = workshop(10, [{ kind: 'jammer', x: 345, floor: 405, hp: 30, interval: 100 }]);
  specializeTower(game, 'west-tower', 'interceptor'); upgradeCore(game, 'west-tower');
  const jammer = game.enemies[0]; jammer.jamTime = 3; jammer.cooldown = 100;
  game.endless.spawned = 0; game.endless.spawnClock = 1000; game.phase = 'playing';
  game.bullets = [bullet(350, 430), bullet(365, 430), bullet(380, 430)];
  advance(game, .3); assert.equal(game.bullets.length, 3);
  jammer.hp = 0; game.phase = 'paused'; advance(game, 3); assert.equal(game.bullets.length, 3);
  game.phase = 'playing'; step(game, {}, 1 / 120); assert.equal(game.bullets.length, 1);
});

test('induction towers chain once before a core, then reach two distinct secondary targets for 70 percent damage', () => {
  const enemies = [430, 540, 650].map(x => ({ kind: 'mortar', x, floor: 480, hp: 30, interval: 100 }));
  for (const core of [false, true]) {
    const game = workshop(10, enemies); specializeTower(game, 'west-tower', 'induction');
    if (core) upgradeCore(game, 'west-tower');
    game.phase = 'playing'; game.endless.spawned = 0; game.endless.spawnClock = 1000;
    game.enemies.forEach(enemy => { enemy.cooldown = 100; });
    advance(game, .45);
    const damages = game.enemies.map(enemy => 30 - enemy.hp);
    assert.ok(damages[0] > 0); assert.ok(Math.abs(damages[1] - damages[0] * .7) < .0001);
    assert.equal(damages[2], core ? damages[1] : 0);
  }
});
