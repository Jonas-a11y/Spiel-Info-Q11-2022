import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop } from '../src/arsenal.mjs';
import { buyResearch } from '../src/nightwatch-upgrades.mjs';
import { buildDefense, specializeTower, setTargetMode } from '../src/defenses.mjs';

function arena(wave = 1, enemies = []) {
  const game = createGame(nightwatch, { coins: 100 });
  game.endless.wave = wave - 1; startWave(game);
  game.endless.spawnClock = 1000;
  game.enemies = createGame({ ...nightwatch, enemies }).enemies;
  return game;
}
const advance = (game, seconds, input = {}) => { for (let n = 0; n < Math.round(seconds * 120); n++) step(game, input, 1 / 120); };

test('EMP clears nearby hostile projectiles, interrupts attacks and spends a finite wave charge', () => {
  const game = arena(1, [{ kind: 'shield', x: 650, floor: 580, hp: 10, interval: .1 }]);
  game.enemies[0].warning = .5; game.enemies[0].aim = { x: 550, y: 550 };
  game.bullets.push({ x: 570, y: 540, vx: 0, vy: 0, enemy: true, life: 5 },
    { x: 950, y: 540, vx: 0, vy: 0, enemy: true, life: 5 }, { x: 580, y: 510, vx: 0, vy: 0, enemy: false, life: 5 });
  step(game, { pulsePressed: true }, 1 / 120);
  assert.equal(game.endless.pulseCharges, 0); assert.equal(game.player.health, 7);
  assert.deepEqual(game.bullets.map(b => b.x), [950, 580]);
  advance(game, 1.5); assert.equal(game.enemies[0].warning, 0);
  assert.ok(game.enemies[0].exposed > 0);
  const before = game.events.filter(e => e.type === 'pulse').length;
  step(game, { pulsePressed: true }, 1 / 120);
  assert.equal(game.events.filter(e => e.type === 'pulse').length, before);
  startWave(game); assert.equal(game.endless.pulseCharges, 1);
});

test('EMP research refills extra charges only for the next wave and pause freezes its effect', () => {
  const game = arena(5, [{ kind: 'runner', x: 650, floor: 580, hp: 20, interval: 1 }]);
  prepareShop(game, { x: 0 });
  assert.ok(buyResearch(game, 'pulse')); assert.ok(buyResearch(game, 'pulse'));
  assert.equal(game.endless.pulseCharges, 1);
  startWave(game); assert.equal(game.endless.pulseCharges, 2);
  step(game, { pulsePressed: true }, 1 / 120);
  const clock = game.endless.pulseCooldown; game.phase = 'paused'; advance(game, 5, { pulsePressed: true });
  assert.equal(game.endless.pulseCharges, 1); assert.equal(game.endless.pulseCooldown, clock);
});

test('relay jobs require held interaction in range, preserve partial work, and reward once on wave clear', () => {
  const game = arena();
  advance(game, 3, { interactHeld: true }); assert.equal(game.endless.operation.progress, 0);
  Object.assign(game.player, { x: 254, y: 424, vx: 0, vy: 0 });
  advance(game, 1, { interactHeld: true });
  const progress = game.endless.operation.progress;
  advance(game, 1); assert.equal(game.endless.operation.progress, progress);
  advance(game, 1.6, { interactHeld: true });
  assert.equal(game.endless.rescued, 1); assert.equal(game.inventory.coins, 100);
  advance(game, 1, { interactHeld: true }); assert.equal(game.endless.rescued, 1);
  game.endless.spawned = game.endless.total; step(game, {}, 1 / 120);
  assert.equal(game.phase, 'workshop'); assert.equal(game.inventory.coins, 114);
  advance(game, 5); assert.equal(game.inventory.coins, 114);
});

test('data jobs need all three capsules; holding the send window outside its zone loses progress', () => {
  const salvage = arena(2);
  for (const [i, capsule] of salvage.endless.operation.capsules.entries()) {
    Object.assign(salvage.player, { x: capsule.x - 11, y: capsule.y - 29, vx: 0, vy: 0 });
    step(salvage, {}, 1 / 120);
    assert.equal(salvage.endless.operation.complete, i === 2);
  }
  assert.equal(salvage.endless.rescued, 1);
  const hold = arena(3); Object.assign(hold.player, { x: 549, y: 324 });
  advance(hold, 2, { interactHeld: true }); assert.ok(hold.endless.operation.progress > 1.9);
  Object.assign(hold.player, { x: 900, y: 524 }); advance(hold, 1, { interactHeld: true });
  assert.ok(hold.endless.operation.progress < 1.6); assert.equal(hold.endless.rescued, 0);
});

test('field repair needs time and money, cannot build into Noa, and requires release before paying again', () => {
  const game = arena(); prepareShop(game, { x: 0 }); buildDefense(game, 'west-wall');
  const wall = game.defenses[0]; wall.hp = 0; game.phase = 'playing';
  Object.assign(game.player, { x: wall.x, y: 524 }); advance(game, 2, { interactHeld: true });
  assert.equal(game.inventory.coins, 95); assert.equal(wall.hp, 0);
  Object.assign(game.player, { x: 330, y: 524, vx: 0 }); advance(game, .8, { interactHeld: true });
  assert.equal(wall.hp, 0); game.phase = 'paused'; advance(game, 5, { interactHeld: true }); assert.equal(wall.hp, 0);
  game.phase = 'playing'; advance(game, .5, { interactHeld: true }); assert.equal(wall.hp, 6); assert.equal(game.inventory.coins, 92);
  advance(game, 3, { interactHeld: true }); assert.equal(game.inventory.coins, 92);
  step(game, {}, 1 / 120); advance(game, 1.3, { interactHeld: true }); assert.equal(wall.hp, 10); assert.equal(game.inventory.coins, 89);
});

test('menders visibly wind up before healing living allies and cannot resurrect a destroyed machine', () => {
  const game = arena(6, [{ kind: 'mender', x: 270, floor: 390, hp: 10, interval: 100 },
    { kind: 'mortar', x: 300, floor: 480, hp: 10, interval: 100 }]);
  game.enemies[1].hp = 4; advance(game, 1.4);
  assert.ok(game.enemies[0].warning > 0); assert.equal(game.enemies[1].hp, 4);
  advance(game, 1); assert.equal(game.enemies[1].hp, 6);
  game.enemies[1].hp = 0; advance(game, 6); assert.equal(game.enemies[1].hp, 0);
});

test('a jammer stops a nearby turret after warning; EMP breaks the interference', () => {
  const game = arena(8, [{ kind: 'jammer', x: 310, floor: 320, hp: 100, interval: 100 }]);
  prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower'); game.phase = 'playing';
  advance(game, 2.5); const shots = game.events.filter(e => e.type === 'tower-shot').length;
  assert.ok(game.defenses[2].jammed); advance(game, .6);
  assert.equal(game.events.filter(e => e.type === 'tower-shot').length, shots);
  Object.assign(game.player, { x: 310, y: 324 });
  step(game, { pulsePressed: true }, 1 / 120);
  assert.equal(game.defenses[2].jammed, false); advance(game, 1.2);
  assert.ok(game.events.filter(e => e.type === 'tower-shot').length > shots);
});

test('targeting chooses nearby, heavy, flying or supporting opponents and the setting survives upgrades', () => {
  const targets = [
    { kind: 'mortar', x: 250, floor: 480, hp: 10, interval: 100 },
    { kind: 'mortar', x: 530, floor: 580, hp: 30, interval: 100 },
    { kind: 'drone', x: 180, floor: 370, hp: 10, interval: 100 },
    { kind: 'mender', x: 530, floor: 330, hp: 10, interval: 100 },
  ];
  for (const [mode, index] of [['near', 0], ['heavy', 1], ['air', 2], ['support', 3]]) {
    const game = arena(1, targets); prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower');
    assert.ok(setTargetMode(game, 'west-tower', mode)); buildDefense(game, 'west-tower');
    assert.equal(game.defenses[2].targetMode, mode); game.phase = 'playing'; advance(game, .6);
    assert.ok(game.enemies[index].hp < targets[index].hp, mode + ' priority receives the shot');
    assert.equal(game.enemies.filter((e, i) => e.hp < targets[i].hp).length, 1);
  }
});

test('rail impacts shatter cryo once for extra damage and consume the slow effect', () => {
  const game = arena(1, [{ kind: 'mortar', x: 600, floor: 480, hp: 20, interval: 100 }]);
  prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower'); buildDefense(game, 'west-tower'); specializeTower(game, 'west-tower', 'rail');
  game.enemies[0].slow = 1.8; game.phase = 'playing'; advance(game, .6);
  assert.ok(Math.abs(game.enemies[0].hp - 13.73) < .0001); assert.equal(game.enemies[0].slow, 0);
  assert.equal(game.events.filter(e => e.type === 'shatter').length, 1);
});

test('wave income includes collected and recovered coins without subtracting field repairs or carrying prior earnings', () => {
  const game = createGame(nightwatch, { coins: 100 });
  prepareShop(game, { x: 0 }); buildDefense(game, 'west-wall');
  startWave(game); game.endless.spawnClock = 1000;
  const wall = game.defenses[0]; wall.hp = 0;
  Object.assign(game.player, { x: 330, y: 524 });
  game.coins.push({ x: 341, y: 550, collected: false }, { x: 900, y: 550, collected: false });
  advance(game, 1.3, { interactHeld: true });
  assert.equal(game.inventory.coins, 93, 'one coin collected and three spent on a field repair');
  game.endless.spawned = game.endless.total; step(game, {}, 1 / 120);
  assert.equal(game.inventory.coins, 102);
  assert.equal(game.endless.report.reward, 10, 'both coins and eight wave-bonus coins count as income');
  startWave(game); game.endless.spawned = game.endless.total;
  step(game, {}, 1 / 120);
  assert.equal(game.endless.report.reward, 10, 'wave two reports only its own bonus');
  assert.equal(game.inventory.coins, 112);
});
