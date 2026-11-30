import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop } from '../src/arsenal.mjs';
import { buildDefense } from '../src/defenses.mjs';
import { createNightwatchPilot } from './nightwatch-pilot.mjs';
import { arenaForWave, arenaTerrain } from '../src/nightwatch-arenas.mjs';
import { encodeNightwatch, decodeNightwatch } from '../src/nightwatch-save.mjs';

const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

test('all three operations remain reachable on each changing island position', () => {
  for (const wave of [1, 2, 3, 6, 7, 8, 11, 12, 13, 16]) {
    const game = createGame(nightwatch); game.endless.wave = wave - 1; startWave(game);
    game.endless.spawnClock = 1000;
    const pilot = createNightwatchPilot(game);
    for (let tick = 0; tick < 35 * 120 && !game.endless.operation.complete; tick++) step(game, pilot(game), 1 / 120);
    assert.ok(game.endless.operation.complete, 'reachable operation in wave ' + wave + ' / ' + arenaForWave(wave).name);
    assert.equal(game.endless.rescued, 1);
    assert.ok(game.terrain.every(rect => rect.x >= 0 && rect.x + rect.w <= game.level.width));
    for (const site of game.defenses) assert.ok(!arenaForWave(wave).additions.some(rect => overlap(site, rect)), 'free build site ' + site.id);
  }
});

test('the workshop checkpoint restores its location and the next wave changes terrain without losing built defenses', () => {
  const game = createGame(nightwatch, { coins: 12 }); prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower'); game.endless.wave = 5; startWave(game);
  game.endless.spawned = game.endless.total; step(game, {}, 1 / 120);
  const saved = decodeNightwatch(encodeNightwatch(game));
  assert.ok(saved); assert.deepEqual(saved.terrain, arenaTerrain(nightwatch, 6));
  const buildings = game => game.defenses.map(({ id, tier, hp, core, specialization }) => ({ id, tier, hp, core, specialization }));
  const before = buildings(saved);
  saved.endless.wave = 10; startWave(saved);
  assert.deepEqual(saved.terrain, arenaTerrain(nightwatch, 11));
  assert.deepEqual(buildings(saved), before);
  assert.equal(arenaForWave(16).id, 'quay');
});
