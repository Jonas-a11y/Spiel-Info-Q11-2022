import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop, buyItem, shopOffers } from '../src/arsenal.mjs';
import { buildDefense, specializeTower, upgradeCore } from '../src/defenses.mjs';
import { buyResearch } from '../src/nightwatch-upgrades.mjs';
import { createNightwatchPilot } from './nightwatch-pilot.mjs';

const advance = (game, seconds, input = {}) => { for (let i = 0; i < Math.round(seconds * 120); i++) step(game, input, 1 / 120); };
const warden = () => createGame({ ...nightwatch, enemies: [{ kind: 'warden', boss: true, x: 760, floor: 580, hp: 100, interval: 3 }] });

test('the warden locks telegraphs, opens its core after firing and pauses every attack clock', () => {
  const game = warden(), boss = game.enemies[0];
  advance(game, 1.3); assert.ok(boss.warning > 0); assert.equal(game.bullets.length, 0);
  const aim = { ...boss.aim }; game.player.x = 450; advance(game, .5);
  assert.deepEqual(boss.aim, aim);
  const warning = boss.warning; game.phase = 'paused'; advance(game, 5); assert.equal(boss.warning, warning);
  game.phase = 'playing'; advance(game, .6);
  assert.ok(game.bullets.some(b => b.enemy)); assert.ok(boss.exposed > 2);
  const patterns = new Set([boss.pattern]);
  game.player.invincible = 100;
  for (let i = 0; i < 2000; i++) { step(game, {}, 1 / 120); if (boss.warning) patterns.add(boss.pattern); }
  assert.deepEqual([...patterns], ['salvo', 'mortar', 'ground']);
});

test('closed warden armor reduces real hits; EMP interrupts its attack and opens the core', () => {
  const hit = (emp = false) => {
    const game = warden(), enemies = game.enemies; startWave(game); game.enemies = enemies; game.endless.spawnClock = 100;
    Object.assign(game.player, { x: 620, y: 524 });
    const boss = game.enemies[0]; boss.cooldown = 100; boss.warning = .8; boss.aim = { x: 630, y: 550 };
    boss.pattern = 'salvo'; boss.shots = 3;
    step(game, { pulsePressed: emp, shootHeld: true, aim: { x: 800, y: 546 } }, 1 / 120); advance(game, .25);
    return { game, damage: 100 - boss.hp };
  };
  assert.ok(Math.abs(hit().damage - .4) < .001);
  const opened = hit(true); assert.ok(Math.abs(opened.damage - 1) < .001);
  assert.equal(opened.game.enemies[0].warning, 0); assert.ok(opened.game.enemies[0].stun > 0);
});

test('a ground wave can be jumped and a barricade absorbs it before it reaches Noa', () => {
  const groundWave = (jump = false, wall = false) => {
    const game = warden(); game.enemies[0].cooldown = 100;
    Object.assign(game.player, { x: 530, y: 524, grounded: true });
    if (wall) { prepareShop(game, { x: 0 }); game.inventory.coins = 5; buildDefense(game, 'west-wall'); game.phase = 'playing'; }
    game.bullets.push({ x: 300, y: 568, vx: 250, vy: 0, enemy: true, life: 4, shockwave: true });
    advance(game, .55); step(game, { jumpPressed: jump, jumpHeld: true }, 1 / 120); advance(game, .55, { jumpHeld: true });
    return game;
  };
  assert.equal(groundWave().player.health, 6);
  assert.equal(groundWave(true).player.health, 7);
  const protectedGame = groundWave(false, true); assert.equal(protectedGame.player.health, 7); assert.equal(protectedGame.defenses[0].hp, 9);
});

test('core upgrades spend scarce cores and coins, require tier three, cap at three and adapt on specialization change', () => {
  const game = createGame(nightwatch, { coins: 300 }); prepareShop(game, { x: 0 });
  game.endless.cores = 4;
  buildDefense(game, 'west-tower'); buildDefense(game, 'west-tower'); specializeTower(game, 'west-tower', 'rail');
  assert.equal(upgradeCore(game, 'west-tower'), false);
  buildDefense(game, 'west-tower'); const balance = game.inventory.coins;
  assert.ok(upgradeCore(game, 'west-tower')); assert.equal(game.inventory.coins, balance - 18); assert.equal(game.endless.cores, 3);
  game.phase = 'playing'; assert.equal(upgradeCore(game, 'west-tower'), false); prepareShop(game, { x: 0 });
  specializeTower(game, 'west-tower', 'cryo'); assert.equal(game.defenses[2].core, 1);
  assert.ok(upgradeCore(game, 'west-tower')); assert.ok(upgradeCore(game, 'west-tower'));
  assert.equal(upgradeCore(game, 'west-tower'), false); assert.equal(game.endless.cores, 1);
  assert.equal(upgradeCore(game, 'west-wall'), false);
  assert.equal(createGame(nightwatch).endless.cores, 0);
});

test('twin barrels hit separate targets, frost nets slow a group, and improved rail reaches extra shields', () => {
  const ready = (type, enemies) => {
    const game = createGame({ ...nightwatch, enemies }, { coins: 100 }); prepareShop(game, { x: 0 });
    for (let i = 0; i < 3; i++) buildDefense(game, 'west-tower');
    specializeTower(game, 'west-tower', type); game.endless.cores = 1; upgradeCore(game, 'west-tower'); game.phase = 'playing';
    return game;
  };
  const twin = ready('rapid', [{ kind: 'mortar', x: 230, floor: 480, hp: 20, interval: 100 }, { kind: 'mortar', x: 530, floor: 580, hp: 20, interval: 100 }]);
  advance(twin, .4); assert.ok(twin.enemies.every(e => e.hp < 20));
  const frost = ready('cryo', [{ kind: 'mortar', x: 540, floor: 480, hp: 20, interval: 100 }, { kind: 'shield', x: 590, floor: 480, hp: 20, interval: 100 }]);
  advance(frost, .5); assert.ok(frost.enemies.every(e => e.slow > 1.8)); assert.equal(frost.enemies[1].hp, 20, 'secondary frost slows without dealing splash damage');
  const rail = ready('rail', [430, 490, 550, 610, 670].map(x => ({ kind: 'shield', x, floor: 480, hp: 20, interval: 100 })));
  advance(rail, .65); assert.ok(rail.enemies.every(e => e.hp < 14));
});

test('fifteen waves with every radio job award boss cores once and fund both turret paths', () => {
  const game = createGame(nightwatch, { coins: 12 }); prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower');
  let earned = 0, spent = 0; const jobs = new Set();
  for (let wave = 1; wave <= 15; wave++) {
    while (buyItem(game, 'heal')) {}
    buyItem(game, 'revolver');
    for (const item of shopOffers(game)) buyItem(game, item.id);
    if (wave >= 3) { buildDefense(game, 'west-tower'); specializeTower(game, 'west-tower', 'rail'); }
    if (wave >= 6) { buildDefense(game, 'east-tower'); specializeTower(game, 'east-tower', 'cryo'); }
    const site = wave > 10 ? 'east-tower' : 'west-tower';
    if (upgradeCore(game, site)) spent++;
    for (const id of ['medical', 'pulse', 'capacitors', 'overdrive']) buyResearch(game, id);
    startWave(game); const pilot = createNightwatchPilot(game);
    for (let tick = 0; tick < 24000 && game.phase === 'playing'; tick++) { step(game, pilot(game), 1 / 120); game.events = []; }
    assert.equal(game.phase, 'workshop', 'wave ' + wave);
    assert.equal(game.endless.operation.complete, true, 'radio job in wave ' + wave);
    jobs.add(game.endless.operation.kind);
    for (const [kind, firstWave] of [['mender', 6], ['jammer', 8], ['hunter', 11]]) assert.equal(game.enemies.some(e => e.kind === kind), wave >= firstWave);
    earned += game.endless.report.coreReward;
    assert.equal(earned, Math.floor(wave / 5));
    const cores = game.endless.cores; advance(game, 5); assert.equal(game.endless.cores, cores);
  }
  assert.deepEqual([...jobs], ['relay', 'salvage', 'hold']); assert.equal(game.endless.rescued, 15);
  assert.equal(earned, 3); assert.equal(spent, 2); assert.equal(game.endless.cores, 1);
  assert.equal(game.defenses[2].core, 1); assert.equal(game.defenses[3].core, 1);
});

test('hunters pursue Noa in both directions without entering the arena platforms', () => {
  const game = createGame({ ...nightwatch, enemies: [{ kind: 'hunter', x: 80, floor: 300, hp: 30, speed: 100, interval: 100 }] });
  const hunter = game.enemies[0]; hunter.cooldown = 100; game.player.x = 900;
  const tick = seconds => {
    for (let n = 0; n < seconds * 120; n++) {
      step(game, {}, 1 / 120);
      assert.ok(game.terrain.every(r => hunter.x >= r.x + r.w || hunter.x + hunter.w <= r.x || hunter.y >= r.y + r.h || hunter.y + hunter.h <= r.y));
    }
  };
  tick(4); assert.ok(hunter.x > 500);
  game.player.x = 80; tick(5); assert.ok(hunter.x < 300);
});

test('later alarm levels strengthen actual enemy projectiles and shield plates absorb part of the hit', () => {
  const firstHit = wave => {
    const game = createGame(nightwatch, { armor: 1 }); game.endless.wave = wave - 1; startWave(game); step(game, {}, 1 / 120);
    game.endless.spawnClock = 100; const enemy = game.enemies[0];
    Object.assign(game.player, { x: enemy.x < 500 ? 280 : 830, y: 424, vx: 0, vy: 0, invincible: 0 });
    for (let n = 0; n < 1000 && !game.events.some(e => e.type === 'hurt'); n++) step(game, {}, 1 / 120);
    assert.ok(game.events.some(e => e.type === 'hurt')); assert.equal(game.player.shield, 0);
    return game.player.health;
  };
  assert.equal(firstHit(2), 7);
  assert.equal(firstHit(17), 6);
  assert.equal(firstHit(32), 5);
});
