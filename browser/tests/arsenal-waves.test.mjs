import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { buyItem, prepareShop, shopOffers, rerollShop, equipWeapon, maxHealth, weaponStats, moduleCost } from '../src/arsenal.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { skins, skinUnlocked } from '../src/cosmetics.mjs';
import { chapters } from '../src/level.mjs';
import { buildDefense, defenseHealth } from '../src/defenses.mjs';
import { waveInput } from './wave-pilot.mjs';
import { drawMagazine } from '../src/render.mjs';
const fixture = extra => ({ chapter: 1, width: 1200, height: 600, spawn: { x: 60, y: 444 },
  terrain: [{ x: 0, y: 500, w: 1200, h: 100 }], stations: [], enemies: [], coins: [], medkits: [], exit: { x: 1100, floor: 500 }, ...extra });
const advance = (game, seconds, input = {}) => {
  for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(game, input, 1 / 120);
};

test('module stock persists when reopening a workshop; rerolls cost money and stacks have a cap', () => {
  const game = createGame(fixture(), { coins: 500 });
  const shop = { x: 0 }; prepareShop(game, shop);
  const loader = shopOffers(game).find(item => item.id === 'loader');
  assert.ok(loader);
  const cost = moduleCost(game.inventory, loader);
  assert.ok(buyItem(game, 'loader')); assert.equal(game.inventory.coins, 500 - cost);
  prepareShop(game, shop); assert.equal(buyItem(game, 'loader'), false);
  const before = game.inventory.coins; assert.ok(rerollShop(game)); assert.equal(game.inventory.coins, before - 2);
  for (let n = 0; n < 8; n++) { buyItem(game, 'loader'); rerollShop(game); }
  assert.equal(game.inventory.loader, 4);
  assert.equal(buyItem(game, 'loader'), false);
  assert.ok(weaponStats(game.inventory).reload > .6);
});

test('weapon purchases evolve at tier three and switching always loads the new magazine', () => {
  const game = createGame(fixture(), { coins: 100 }); prepareShop(game, { x: 0 });
  assert.ok(buyItem(game, 'carbine')); assert.equal(game.inventory.weapon, 'carbine');
  assert.equal(game.player.ammo, 0);
  assert.ok(buyItem(game, 'carbine')); assert.ok(buyItem(game, 'carbine'));
  const coins = game.inventory.coins;
  assert.equal(buyItem(game, 'carbine'), false); assert.equal(game.inventory.coins, coins);
  assert.equal(weaponStats(game.inventory).name, 'Nordlicht');
  assert.equal(weaponStats(game.inventory).magazine, 12);
  game.phase = 'playing'; advance(game, 1.8); assert.equal(game.player.ammo, 12);
  equipWeapon(game, 'revolver'); assert.equal(game.player.ammo, 0);
  equipWeapon(game, 'carbine'); assert.equal(game.player.ammo, 0);
  advance(game, 1.5); assert.equal(game.player.ammo, 0);
  advance(game, .2); assert.equal(game.player.ammo, 12);
});

test('a fully upgraded suit cannot spend money on unusable module rerolls', () => {
  const game = createGame(fixture(), { coins: 80, power: 10, loader: 4, filter: 4, vitality: 5, armor: 4, magnet: 4 });
  prepareShop(game, { x: 0 });
  assert.equal(rerollShop(game), false);
  assert.equal(game.inventory.coins, 80);
  game.inventory.power = 9;
  assert.equal(rerollShop(game), true, 'rerolls remain available if any module can still improve');
  assert.equal(game.inventory.coins, 78);
});

test('switching from a firing carbine to the revolver renders its reload magazine', () => {
  const reload = {}, drawn = [];
  const canvas = { getContext: () => ({ clearRect() {}, drawImage(image) { drawn.push(image); } }) };
  drawMagazine(canvas, { 'magazine-reload': reload }, { ammo: 0, reload: 1, reloadDuration: 1.2 },
    { time: 1, ammo: 11, weapon: 'carbine' }, 1.05, { id: 'revolver' });
  assert.deepEqual(drawn, [reload]);
});

test('scatter pellets consume one round and the evolved revolver penetrates two targets', () => {
  const scatter = createGame(fixture(), { weapon: 'scatter', weapons: { scatter: 3 } });
  step(scatter, { shootHeld: true, aim: { x: 1000, y: 468 } }, 1 / 120);
  assert.equal(scatter.bullets.length, 6); assert.equal(scatter.player.ammo, 1);
  const game = createGame(fixture({ enemies: [{ x: 280, floor: 500, hp: 3, interval: 10 }, { x: 380, floor: 500, hp: 3, interval: 10 }] }), { weapons: { revolver: 3 } });
  step(game, { shootHeld: true, aim: { x: 1000, y: 468 } }, 1 / 120); advance(game, .5);
  assert.ok(game.enemies.every(e => e.hp > 1 && e.hp < 1.2));
});

test('health and protection modules apply immediately; the magnet attracts distant salvage', () => {
  const game = createGame(fixture({ coins: [[170, 460]] }), { coins: 100, magnet: 3 });
  prepareShop(game, { x: 0 }); assert.ok(buyItem(game, 'vitality'));
  assert.equal(maxHealth(game.inventory), 9); assert.equal(game.player.health, 9);
  rerollShop(game); assert.ok(buyItem(game, 'armor'));
  assert.equal(game.player.shield, 1);
  game.phase = 'playing';
  game.bullets.push({ x: 80, y: 470, vx: -10, vy: 0, enemy: true, life: 1 });
  advance(game, .8);
  assert.equal(game.player.health, 9); assert.equal(game.player.shield, 0);
  assert.equal(game.collected, 1);
});

test('escort waits outside its range and a repair needs held interaction', () => {
  const game = createGame(fixture({ stations: [{ kind: 'escort', x: 80, floor: 500, name: 'Wagen', endX: 400 }] }));
  step(game, { interactPressed: true }, 1 / 120); advance(game, 4);
  assert.ok(game.stations[0].x < 300); assert.equal(game.stations[0].active, false);
  advance(game, 4, { axis: 1 }); assert.ok(game.stations[0].active);
  const repair = createGame(fixture({ stations: [{ kind: 'repair', x: 80, floor: 500, duration: 2, name: 'Filter' }] }));
  step(repair, { interactPressed: true }, 1 / 120); advance(repair, 3);
  assert.equal(repair.stations[0].active, false);
  advance(repair, 2.1, { interactHeld: true }); assert.ok(repair.stations[0].active);
});

test('new enemies warn before charging or launching arcing shells', () => {
  for (const kind of ['runner', 'spitter', 'mortar']) {
    const game = createGame(fixture({ enemies: [{ kind, x: kind === 'runner' ? 180 : 370, floor: 500, hp: 20, interval: 3 }] }));
    let warned = false, attacked = false;
    for (let i = 0; i < 600; i++) {
      step(game, {}, 1 / 120);
      warned ||= game.enemies[0].warning > 0;
      attacked ||= kind === 'runner' ? game.player.health < 7 : game.bullets.some(b => b.gravity === 420);
    }
    assert.ok(warned, kind + ' warning'); assert.ok(attacked, kind + ' attack');
  }
});

test('nightwatch stays locked to combat, telegraphs spawns, scales waves and caps concurrent enemies', () => {
  const game = createGame(nightwatch);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.phase, 'playing'); assert.equal(game.inventory.coins, 0);
  startWave(game); step(game, {}, 1 / 120);
  const first = game.enemies[0]; assert.ok(first.spawnAt > game.time);
  const firstHp = first.hp, firstCount = game.endless.total;
  const late = createGame(nightwatch); late.endless.wave = 19; startWave(late);
  late.player.invincible = 1000; advance(late, 60);
  assert.ok(late.endless.total > firstCount); assert.ok(late.enemies[0].hp > firstHp);
  assert.ok(late.enemies.filter(enemy => enemy.hp > 0).length <= 18);
});

test('cleared waves award once, stop all simulation during shopping and retain the build', () => {
  const game = createGame(nightwatch, { loader: 2, weapons: { scatter: 2 } });
  startWave(game); game.player.invincible = 1000;
  for (let i = 0; i < 5000 && game.phase === 'playing'; i++) {
    step(game, {}, 1 / 120);
    // Completed encounters are a fixture here; weapon damage is covered above.
    for (const enemy of game.enemies) enemy.hp = 0;
  }
  assert.equal(game.phase, 'workshop'); assert.equal(game.endless.cleared, 1);
  const coins = game.inventory.coins, time = game.time;
  advance(game, 20, { axis: 1 }); assert.equal(game.inventory.coins, coins); assert.equal(game.time, time);
  startWave(game); assert.equal(game.endless.wave, 2);
  assert.equal(game.inventory.loader, 2); assert.equal(game.inventory.weapons.scatter, 2);
});

test('outfits unlock from chapter and wave milestones', () => {
  const unlocked = completed => skins.filter(s => skinUnlocked(s, new Set(completed), 0)).map(s => s.id);
  assert.deepEqual(unlocked([]), ['noa']); assert.deepEqual(unlocked([3]), ['noa', 'rust']);
  assert.ok(skinUnlocked(skins.find(s => s.id === 'ember'), new Set(), 5));
  assert.ok(!skinUnlocked(skins.find(s => s.id === 'ember'), new Set([8]), 4));
  for (const [id, milestone] of [['signal', 15], ['storm', 25]]) {
    const skin = skins.find(skin => skin.id === id);
    assert.equal(skinUnlocked(skin, new Set([8]), milestone - 1), false);
    assert.equal(skinUnlocked(skin, new Set(), milestone), true);
  }
  assert.equal(chapters.length, 8);
});

test('construction spends salvage, blocks hostile shots, and repairs between waves only', () => {
  const game = createGame(nightwatch, { coins: 100 }); prepareShop(game, { x: 0 });
  assert.ok(buildDefense(game, 'west-wall'));
  const wall = game.defenses.find(site => site.id === 'west-wall');
  assert.equal(game.inventory.coins, 95);
  assert.equal(buildDefense(game, 'west-wall', true), false);
  game.phase = 'playing';
  assert.equal(buildDefense(game, 'west-wall'), false);
  game.bullets.push({ x: 300, y: 550, vx: 250, vy: 0, enemy: true, life: 2 });
  advance(game, 1);
  assert.equal(game.player.health, 7); assert.equal(wall.hp, defenseHealth(1) - 1);
  prepareShop(game, { x: 0 }); assert.ok(buildDefense(game, 'west-wall', true));
  assert.equal(game.inventory.coins, 92); assert.equal(wall.hp, defenseHealth(1));
  for (let i = 0; i < 4; i++) assert.ok(buildDefense(game, 'west-wall'));
  assert.equal(buildDefense(game, 'west-wall'), false); assert.equal(wall.tier, 5);
});

test('runners break barricades before advancing and a built turret defeats enemies by itself', () => {
  const game = createGame({ ...nightwatch, enemies: [{ kind: 'runner', x: 270, floor: 580, hp: 10, interval: 2 }] }, { coins: 5 });
  prepareShop(game, { x: 0 }); buildDefense(game, 'west-wall'); game.phase = 'playing';
  const wall = game.defenses.find(site => site.id === 'west-wall');
  advance(game, 2);
  assert.ok(wall.hp > 0 && wall.hp < defenseHealth(1));
  assert.ok(game.enemies[0].x + game.enemies[0].w <= wall.x);
  advance(game, 4);
  assert.equal(wall.hp, 0); assert.ok(game.enemies[0].x > wall.x);
  const turret = createGame({ ...nightwatch, enemies: [{ kind: 'turret', x: 245, floor: 480, hp: 2, interval: 100 }] }, { coins: 10 });
  prepareShop(turret, { x: 0 }); buildDefense(turret, 'west-tower'); turret.phase = 'playing';
  advance(turret, 3);
  assert.equal(turret.enemies[0].hp, 0); assert.equal(turret.player.ammo, 4);
});

test('five nightwatch waves including the siege are beatable with earned purchases and real combat', () => {
  const game = createGame(nightwatch, { coins: 12 }); prepareShop(game, { x: 0 });
  buildDefense(game, 'west-tower');
  for (let wave = 1; wave <= 5; wave++) {
    while (buyItem(game, 'heal')) {}
    buyItem(game, 'revolver');
    for (const item of shopOffers(game)) buyItem(game, item.id);
    startWave(game);
    for (let tick = 0; tick < 36000 && game.phase === 'playing'; tick++) {
      step(game, waveInput(game), 1 / 120); game.events = [];
    }
    assert.equal(game.phase, 'workshop', 'wave ' + wave + ' must finish without reviving');
    assert.equal(game.endless.cleared, wave);
  }
  assert.ok(skinUnlocked(skins.find(s => s.id === 'ember'), new Set(), game.endless.cleared));
});
