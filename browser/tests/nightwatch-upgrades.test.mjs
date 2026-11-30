import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { prepareShop } from '../src/arsenal.mjs';
import { nightwatch, startWave, wavePlan } from '../src/endless.mjs';
import { buildDefense, specializeTower, towerStats, defenseHealth } from '../src/defenses.mjs';
import { buyResearch } from '../src/nightwatch-upgrades.mjs';
const advance = (game, seconds) => { for (let n = 0; n < Math.round(seconds * 120); n++) step(game, {}, 1 / 120); };

test('specializations require a built level-two turret, charge for changes, and survive upgrades', () => {
  const game = createGame(nightwatch, { coins: 100 }); prepareShop(game, { x: 0 });
  assert.equal(specializeTower(game, 'west-tower', 'rail'), false);
  buildDefense(game, 'west-tower'); assert.equal(specializeTower(game, 'west-tower', 'rail'), false);
  buildDefense(game, 'west-tower'); assert.ok(specializeTower(game, 'west-tower', 'rail'));
  assert.equal(game.inventory.coins, 68);
  assert.equal(specializeTower(game, 'west-tower', 'rail'), false);
  const tower = game.defenses.find(site => site.id === 'west-tower');
  const before = towerStats(game, tower);
  buildDefense(game, tower.id); assert.equal(tower.specialization, 'rail');
  assert.ok(towerStats(game, tower).damage > before.damage);
  game.phase = 'playing'; assert.equal(specializeTower(game, tower.id, 'cryo'), false);
  prepareShop(game, { x: 0 }); assert.ok(specializeTower(game, tower.id, 'cryo'));
  assert.equal(towerStats(game, tower).pierce, 0);
  assert.ok(towerStats(game, tower).slow > 0);
});

test('a rail shot penetrates three frontal shields and cryo slows a moving enemy', () => {
  const game = createGame({ ...nightwatch, enemies: [580, 640, 700].map(x => ({ kind: 'shield', x, floor: 480, hp: 6, interval: 100 })) }, { coins: 100 });
  prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower'); buildDefense(game, 'west-tower'); specializeTower(game, 'west-tower', 'rail');
  game.phase = 'playing'; advance(game, .7);
  assert.ok(game.enemies.every(enemy => enemy.hp < 2 && enemy.hp > 0));
  const level = { ...nightwatch, enemies: [{ kind: 'soldier', x: 300, floor: 480, hp: 20, interval: 100, patrol: [220, 345] }] };
  const frozen = createGame(level, { coins: 100 }), normal = createGame(level);
  prepareShop(frozen, { x: 0 }); buildDefense(frozen, 'west-tower'); buildDefense(frozen, 'west-tower'); specializeTower(frozen, 'west-tower', 'cryo');
  frozen.phase = 'playing'; advance(frozen, .9); advance(normal, .9);
  assert.ok(frozen.enemies[0].slow > 0);
  assert.ok(frozen.enemies[0].x > normal.enemies[0].x + 5, 'frozen patrol travels less distance');
});

test('research gates, prices and caps apply; a fresh nightwatch has no inherited research', () => {
  const game = createGame(nightwatch, { coins: 200 }); prepareShop(game, { x: 0 });
  assert.equal(buyResearch(game, 'capacitors'), false);
  assert.ok(buyResearch(game, 'optics')); assert.equal(game.inventory.coins, 192);
  assert.ok(buyResearch(game, 'optics')); assert.equal(game.inventory.coins, 179);
  assert.ok(buyResearch(game, 'optics')); assert.ok(buyResearch(game, 'optics'));
  assert.equal(buyResearch(game, 'optics'), false);
  game.endless.cleared = 10;
  assert.ok(buyResearch(game, 'overdrive')); assert.ok(buyResearch(game, 'overdrive'));
  assert.equal(game.endless.research.overdrive, 2);
  game.inventory.coins = 0; assert.equal(buyResearch(game, 'salvage'), false);
  assert.ok(Object.values(createGame(nightwatch).endless.research).every(value => value === 0));
});

test('optics reaches a distant target and damage research strengthens the actual turret hit', () => {
  const level = { ...nightwatch, enemies: [{ kind: 'mortar', x: 790, floor: 480, hp: 10, interval: 100 }] };
  const normal = createGame(level, { coins: 100 }), upgraded = createGame(level, { coins: 100 });
  for (const game of [normal, upgraded]) {
    prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower');
  }
  upgraded.endless.cleared = 10;
  for (const id of ['optics', 'capacitors', 'overdrive']) assert.ok(buyResearch(upgraded, id));
  for (const game of [normal, upgraded]) { game.phase = 'playing'; advance(game, .9); }
  assert.equal(normal.enemies[0].hp, 10, 'target remains outside the ordinary turret range');
  assert.ok(Math.abs(upgraded.enemies[0].hp - 8.2504) < .0001, 'one upgraded projectile reaches and damages the target');
});

test('overcalibration stacks with weapon modules on a real player hit', () => {
  const game = createGame({ ...nightwatch, enemies: [{ kind: 'turret', x: 700, floor: 580, hp: 10, interval: 100 }] }, { coins: 100, power: 2 });
  prepareShop(game, { x: 0 }); game.endless.cleared = 10;
  assert.ok(buyResearch(game, 'overdrive')); assert.ok(buyResearch(game, 'overdrive'));
  game.phase = 'playing';
  step(game, { shootHeld: true, aim: { x: 721, y: 548 } }, 1 / 120);
  advance(game, .3);
  assert.ok(Math.abs(game.enemies[0].hp - 8.376) < .0001);
});

test('clearing a wave applies medical, salvage and repair research once', () => {
  const game = createGame(nightwatch, { coins: 100 }); prepareShop(game, { x: 0 });
  game.endless.cleared = 3;
  for (const id of ['repairs', 'medical', 'salvage']) assert.ok(buyResearch(game, id));
  buildDefense(game, 'west-wall'); const wall = game.defenses[0]; wall.hp = 0;
  startWave(game); game.player.health = 2; game.player.invincible = 100;
  const coins = game.inventory.coins;
  for (let n = 0; n < 8000 && game.phase === 'playing'; n++) {
    step(game, {}, 1 / 120);
    for (const enemy of game.enemies) enemy.hp = 0;
  }
  assert.equal(game.phase, 'workshop'); assert.equal(game.player.health, 5);
  assert.equal(wall.hp, 3); assert.ok(wall.hp <= defenseHealth(wall.tier));
  assert.equal(game.inventory.coins - coins, 10);
  advance(game, 10); assert.equal(game.inventory.coins - coins, 10); assert.equal(wall.hp, 3);
});

test('wave types rotate, elites arrive, and pressure continues to rise after the enemy cap', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(wave => wavePlan(wave).id), ['assault', 'air', 'armored', 'fallout', 'siege']);
  assert.equal(wavePlan(21).total, wavePlan(40).total);
  assert.ok(wavePlan(40).health > wavePlan(21).health);
  const game = createGame(nightwatch); game.endless.wave = 2; startWave(game);
  game.player.invincible = 100; advance(game, 36);
  assert.ok(game.enemies.some(enemy => enemy.elite)); assert.equal(game.endless.overload, true);
});

test('ash starts after its warning, spares upper platforms, and pauses with the game', () => {
  const game = createGame(nightwatch); game.endless.wave = 3; startWave(game);
  game.endless.spawnClock = 100; game.player.invincible = 100;
  advance(game, 7.5); assert.equal(game.player.contamination, 0);
  game.phase = 'paused'; advance(game, 10); assert.equal(game.player.contamination, 0);
  game.phase = 'playing'; advance(game, 1); assert.ok(game.player.contamination > 0);
  Object.assign(game.player, { x: 280, y: 424, vy: 0 });
  const contamination = game.player.contamination;
  advance(game, 1); assert.equal(game.player.contamination, contamination);
});
