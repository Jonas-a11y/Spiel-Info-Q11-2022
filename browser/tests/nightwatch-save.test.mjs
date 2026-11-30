import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop, buyItem, rerollShop } from '../src/arsenal.mjs';
import { buildDefense, specializeTower, upgradeCore, setTargetMode } from '../src/defenses.mjs';
import { selectContract } from '../src/nightwatch-conditions.mjs';
import { buyResearch } from '../src/nightwatch-upgrades.mjs';
import { encodeNightwatch, decodeNightwatch } from '../src/nightwatch-save.mjs';

function checkpoint() {
  const game = createGame(nightwatch, { coins: 300, rescued: true, truth: true }); prepareShop(game, { x: 0 });
  Object.assign(game.endless, { wave: 5, cleared: 5, cores: 1, rescued: 4,
    report: { time: 48, reward: 60, coreReward: 1, operation: true, contractReward: 0 } });
  buyItem(game, 'arc'); buyItem(game, 'magnet');
  for (let i = 0; i < 3; i++) buildDefense(game, 'west-tower');
  specializeTower(game, 'west-tower', 'rail'); upgradeCore(game, 'west-tower'); setTargetMode(game, 'west-tower', 'support');
  buyResearch(game, 'pulse'); buyResearch(game, 'pulse');
  game.player.health = 4;
  selectContract(game, 'silent');
  return game;
}

test('a checkpoint restores the purchased build, spent stock and next contract without awarding the previous wave twice', () => {
  const original = checkpoint(), text = encodeNightwatch(original), game = decodeNightwatch(text);
  assert.ok(game); assert.equal(game.phase, 'workshop'); assert.equal(game.player.health, 4);
  const balance = original.inventory.coins;
  assert.equal(game.inventory.coins, balance); assert.equal(game.endless.cores, 0);
  assert.equal(game.inventory.rescued, true); assert.equal(game.inventory.truth, true);
  assert.equal(game.defenses[2].core, 1); assert.equal(game.defenses[2].targetMode, 'support');
  assert.equal(buyItem(game, 'magnet'), false, 'the sold module does not restock after loading');
  assert.ok(rerollShop(game)); assert.equal(game.inventory.coins, balance - 2);
  startWave(game);
  assert.equal(game.endless.wave, 6); assert.equal(game.player.ammo, 3); assert.equal(game.endless.pulseCharges, 0);
  assert.equal(game.inventory.coins, balance - 2);
  game.endless.spawnClock = 1000;
  game.enemies = createGame({ ...nightwatch, enemies: [{ kind: 'mortar', x: 245, floor: 480, hp: 100, interval: 100 }] }).enemies;
  for (let tick = 0; tick < 120; tick++) step(game, {}, 1 / 120);
  assert.ok(game.enemies[0].hp < 100, 'the restored tower still defeats nearby targets');
  assert.equal(game.endless.nextContract, 'steady');
  assert.equal(decodeNightwatch(text).inventory.coins, balance, 'loading never mutates the stored checkpoint');
});

test('the first workshop can be restored before any wave and a fresh run keeps no old upgrades', () => {
  const game = createGame(nightwatch, { coins: 12 }); prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower');
  const restored = decodeNightwatch(encodeNightwatch(game)); assert.ok(restored);
  assert.equal(restored.inventory.coins, 2); startWave(restored); assert.equal(restored.endless.wave, 1);
  assert.equal(restored.player.health, 7); assert.equal(restored.endless.pulseCharges, 1);
  assert.equal(createGame(nightwatch).defenses[2].tier, 0);
});

test('damaged or incompatible checkpoints are rejected without creating a partially playable run', () => {
  for (const text of [null, '', '{', 'null', '[]']) assert.equal(decodeNightwatch(text), null);
  const valid = JSON.parse(encodeNightwatch(checkpoint()));
  for (const corrupt of [
    saved => { saved.version = 2; }, saved => { saved.inventory.coins = -1; },
    saved => { saved.health = 1000; }, saved => { saved.health = 0; },
    saved => { saved.inventory.weapon = 'missing'; }, saved => { saved.inventory.loader = 5; },
    saved => { delete saved.research.pulse; }, saved => { saved.cores = 99; },
    saved => { saved.defenses[1].id = saved.defenses[0].id; },
    saved => { saved.defenses[0].specialization = 'rail'; },
    saved => { saved.defenses[2].tier = 1; },
    saved => { saved.defenses[2].core = 4; }, saved => { saved.shop.sold = ['missing']; },
    saved => { saved.report.reward = -1; }, saved => { saved.nextContract = 'missing'; },
  ]) {
    const saved = structuredClone(valid); corrupt(saved);
    assert.equal(decodeNightwatch(JSON.stringify(saved)), null);
  }
});
