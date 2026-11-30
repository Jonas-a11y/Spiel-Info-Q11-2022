import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters } from '../src/level.mjs';
import { createGame, step } from '../src/world.mjs';
import { encodeCampaign, decodeCampaign, checkpointName } from '../src/campaign-save.mjs';
import { prepareShop, buyItem, rerollShop, shopOffers, maxHealth } from '../src/arsenal.mjs';
import { useDevice } from '../src/interactions.mjs';
import { createPilot } from './pilot.mjs';

for (const level of chapters) {
  test('chapter ' + level.chapter + ' remains completable after loading each checkpoint', () => {
    let game = createGame(level), restored = 0, lastCheckpoint = game.checkpoint.x;
    const pilot = createPilot(level.chapter);
    for (let tick = 0; tick < 24000 && game.phase === 'playing'; tick++) {
      step(game, pilot(game), 1 / 120);
      if (tick % 600 === 0) assert.ok(decodeCampaign(encodeCampaign(game)), 'a running mission must produce a valid save');
      if (game.checkpoint.x !== lastCheckpoint) {
        lastCheckpoint = game.checkpoint.x;
        const inventory = structuredClone(game.inventory), checkpoint = { ...game.checkpoint };
        const loaded = decodeCampaign(encodeCampaign(game));
        assert.ok(loaded, 'checkpoint at ' + game.time);
        assert.deepEqual(loaded.inventory, inventory);
        assert.equal(loaded.player.x, checkpoint.x);
        assert.equal(loaded.player.y, checkpoint.y);
        assert.equal(loaded.phase, 'paused');
        assert.equal(loaded.player.health, maxHealth(inventory));
        game = loaded; game.phase = 'playing'; restored++;
      }
      game.events.length = 0;
    }
    assert.ok(restored >= level.stations.length);
    assert.equal(game.phase, 'complete', 'resumed pilot must reach the exit');
    const ending = decodeCampaign(encodeCampaign(game));
    assert.equal(ending.phase, 'complete');
    assert.equal(checkpointName(ending), 'Kapitel abgeschlossen');
    if (level.theme === 'tunnels') assert.equal(ending.inventory.rescued, true);
    if (level.theme === 'archive') { assert.equal(ending.inventory.truth, true); assert.equal(ending.breach.opened, true); }
    const next = createGame(chapters[(level.chapter) % chapters.length], ending.inventory);
    assert.deepEqual(next.inventory, ending.inventory, 'next chapter keeps the saved build');
  });
}

test('shop stock, rerolls and purchases survive closing the campaign without charging twice', () => {
  const game = createGame(chapters[0], { coins: 100 });
  const shop = game.devices.find(device => device.kind === 'workshop');
  prepareShop(game, shop); buyItem(game, 'carbine'); rerollShop(game);
  const offer = shopOffers(game)[0]; buyItem(game, offer.id);
  const resumed = decodeCampaign(encodeCampaign(game));
  assert.ok(resumed);
  assert.deepEqual(resumed.inventory, game.inventory);
  prepareShop(resumed, resumed.devices.find(device => device.kind === 'workshop'));
  assert.deepEqual(shopOffers(resumed), shopOffers(game));
  const coins = resumed.inventory.coins;
  assert.equal(buyItem(resumed, offer.id), false);
  assert.equal(resumed.inventory.coins, coins);
});

test('a restored cache cannot grant its reward again', () => {
  const level = chapters.find(level => level.devices?.some(device => device.kind === 'cache'));
  const game = createGame(level), cache = game.devices.find(device => device.kind === 'cache');
  game.player.x = cache.x - game.player.w / 2; game.player.y = cache.floor - game.player.h;
  useDevice(game, { interactHeld: true }, cache.duration);
  const resumed = decodeCampaign(encodeCampaign(game));
  assert.ok(resumed); const coins = resumed.inventory.coins;
  resumed.player.x = game.player.x; resumed.player.y = game.player.y;
  useDevice(resumed, { interactHeld: true }, cache.duration);
  assert.equal(resumed.inventory.coins, coins);
});

test('loading during a defense preserves killed reinforcements and does not spawn that wave again', () => {
  const game = createGame(chapters[0]), station = game.stations.find(station => station.kind === 'defend');
  game.player.x = station.x - 11; game.player.y = station.floor - 56;
  step(game, { interactPressed: true }, 1 / 120);
  const drone = game.enemies.at(-1); drone.hp = 0;
  const resumed = decodeCampaign(encodeCampaign(game));
  assert.ok(resumed);
  assert.equal(resumed.enemies.at(-1).hp, 0);
  resumed.phase = 'playing'; resumed.player.x = game.player.x; resumed.player.y = game.player.y;
  step(resumed, {}, 1 / 120);
  assert.equal(resumed.enemies.length, game.enemies.length);
  assert.equal(resumed.enemies.at(-1).hp, 0);
});

test('an escort continues from its saved position after returning from the checkpoint', () => {
  const game = createGame(chapters[2]), cart = game.stations.find(station => station.kind === 'escort');
  game.player.x = cart.x - 11; game.player.y = cart.floor - 56;
  step(game, { interactPressed: true }, 1 / 120);
  for (let i = 0; i < 120; i++) step(game, {}, 1 / 120);
  const resumed = decodeCampaign(encodeCampaign(game)), restored = resumed.stations.find(station => station.kind === 'escort');
  assert.equal(restored.x, cart.x); assert.ok(restored.x > restored.originX);
  resumed.phase = 'playing'; resumed.player.x = restored.x - 11; resumed.player.y = restored.floor - 56;
  step(resumed, {}, 1 / 120);
  assert.ok(restored.x > cart.x);
});

test('malformed campaign files are rejected and untrusted extra fields are stripped', () => {
  const game = createGame(chapters[0]), valid = JSON.parse(encodeCampaign(game));
  for (const text of ['null', '{', '[]', ' '.repeat(200001)]) assert.equal(decodeCampaign(text), null);
  for (const corrupt of [
    data => { data.chapter = 9; }, data => { data.inventory.coins = -1; },
    data => { data.inventory.weapons.revolver = 0; }, data => { data.inventory.power = 50; },
    data => { data.checkpoint = 1; }, data => { data.complete = true; },
    data => { data.stations[0].x = -10; }, data => { data.devices[0].active = true; },
    data => { data.enemies[0] = 10000; }, data => { data.reinforcements.push({ x: 20, floor: 300, hp: 2 }); },
    data => { data.cells = []; }, data => { data.carried = 1; }, data => { data.coins[0].x = -1; },
  ]) {
    const input = structuredClone(valid); corrupt(input);
    assert.equal(decodeCampaign(JSON.stringify(input)), null);
  }
  valid.inventory.script = 'untrusted'; valid.devices[0].gate = { x: 0, y: 0, w: 9999, h: 9999 };
  const loaded = decodeCampaign(JSON.stringify(valid));
  assert.equal(loaded.inventory.script, undefined);
  assert.deepEqual(loaded.devices[0].gate, game.devices[0].gate);
});
