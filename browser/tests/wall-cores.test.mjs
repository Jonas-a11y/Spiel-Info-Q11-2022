import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop } from '../src/arsenal.mjs';
import { buildDefense, upgradeCore } from '../src/defenses.mjs';
import { encodeNightwatch, decodeNightwatch } from '../src/nightwatch-save.mjs';

const advance = (game, seconds, input = {}) => { for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(game, input, 1 / 120); };
function workshop() {
  const game = createGame(nightwatch, { coins: 200 });
  Object.assign(game.endless, { wave: 15, cleared: 15, cores: 3, report: { time: 40, reward: 60, operation: false, coreReward: 1, contractReward: 0 } });
  prepareShop(game, { x: 0 });
  buildDefense(game, 'west-wall'); buildDefense(game, 'west-wall');
  return game;
}
function shootWall(game, damage, blast = 0) {
  game.bullets.push({ x: 330, y: 550, vx: 240, vy: 0, enemy: true, life: 1, damage, blast });
  advance(game, .3);
}

test('barricade cores require tier three, consume the shared stock and restore with the workshop checkpoint', () => {
  const game = workshop();
  assert.equal(upgradeCore(game, 'west-wall'), false);
  buildDefense(game, 'west-wall'); const balance = game.inventory.coins;
  for (let core = 0; core < 3; core++) assert.ok(upgradeCore(game, 'west-wall'));
  assert.equal(game.inventory.coins, balance - 18 - 28 - 38);
  assert.equal(game.endless.cores, 0);
  assert.equal(upgradeCore(game, 'west-wall'), false);
  const restored = decodeNightwatch(encodeNightwatch(game));
  assert.ok(restored); assert.equal(restored.defenses[0].core, 3);
  startWave(restored); restored.endless.spawnClock = 1000;
  shootWall(restored, 6); assert.equal(restored.defenses[0].hp, 15);
});

test('dampers reduce bullets and mortar impacts, allow chip damage and survive destruction plus field repair', () => {
  const game = workshop(); buildDefense(game, 'west-wall');
  upgradeCore(game, 'west-wall'); upgradeCore(game, 'west-wall');
  startWave(game); game.endless.spawnClock = 1000;
  const wall = game.defenses[0];
  shootWall(game, 4); assert.equal(wall.hp, 16);
  shootWall(game, 1); assert.equal(wall.hp, 15, 'even a weak projectile deals one damage');
  shootWall(game, 4, 58); assert.equal(wall.hp, 9, 'a mortar deals twice its damage before armor');
  shootWall(game, 20); assert.equal(wall.hp, 0);
  Object.assign(game.player, { x: 410, y: 524, vx: 0, vy: 0 });
  advance(game, 1.3, { interactHeld: true }); assert.equal(wall.hp, 6);
  shootWall(game, 4); assert.equal(wall.hp, 4, 'rebuilt walls retain their dampers');
});
