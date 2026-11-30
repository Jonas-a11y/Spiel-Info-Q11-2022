import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop } from '../src/arsenal.mjs';
import { buildDefense, setTargetMode } from '../src/defenses.mjs';

const advance = (game, seconds, input = {}) => { for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(game, input, 1 / 120); };
function breacher() {
  const game = createGame({ ...nightwatch, enemies: [{ kind: 'sapper', x: 260, floor: 580, hp: 15, damage: 2, interval: 2, pace: 1 }] }, { coins: 100 });
  prepareShop(game, { x: 0 });
  for (let i = 0; i < 3; i++) buildDefense(game, 'west-wall');
  game.phase = 'playing';
  return game;
}

test('breachers seek barricades, announce a stationary blast, and can be stopped by destroying them', () => {
  const game = breacher(), enemy = game.enemies[0], wall = game.defenses[0];
  Object.assign(game.player, { x: 900, y: 524 });
  advance(game, .6); assert.ok(enemy.x > 260); assert.ok(enemy.warning > 0); assert.equal(wall.hp, 18);
  const x = enemy.x; advance(game, .5); assert.equal(enemy.x, x); assert.equal(wall.hp, 18);
  advance(game, 1); assert.equal(wall.hp, 2); assert.equal(enemy.hp, 0); assert.equal(game.player.health, 7);
  assert.equal(game.coins.length, 0, 'a self-detonation does not pay a destruction reward');
  const stopped = breacher(); advance(stopped, .6); stopped.enemies[0].hp = 0; advance(stopped, 3);
  assert.equal(stopped.defenses[0].hp, 18);
});

test('EMP interrupts breacher ignition and escaping its marked radius avoids blast damage', () => {
  const game = breacher(), enemy = game.enemies[0];
  const enemies = game.enemies; startWave(game); game.enemies = enemies; game.endless.spawnClock = 1000;
  Object.assign(game.player, { x: 410, y: 524 }); advance(game, .6);
  assert.ok(enemy.warning > 0); step(game, { pulsePressed: true }, 1 / 120);
  assert.equal(enemy.warning, 0); advance(game, 1.8); assert.equal(game.defenses[0].hp, 18);
  for (const flee of [false, true]) {
    const blast = breacher(); Object.assign(blast.player, { x: 315, y: 524 }); advance(blast, .6);
    if (flee) Object.assign(blast.player, { x: 540, y: 524 });
    advance(blast, 2);
    assert.equal(blast.player.health, flee ? 7 : 3);
  }
});

test('a focus mark overrides automatic priorities only while the target is alive, visible and in range', () => {
  const game = createGame({ ...nightwatch, enemies: [
    { kind: 'mortar', x: 245, floor: 480, hp: 40, interval: 100 },
    { kind: 'drone', x: 120, floor: 350, hp: 40, interval: 100 },
    { kind: 'mortar', x: 980, floor: 580, hp: 40, interval: 100 },
  ] }, { coins: 100 });
  prepareShop(game, { x: 0 }); buildDefense(game, 'west-tower'); setTargetMode(game, 'west-tower', 'air'); game.phase = 'playing';
  step(game, { markPressed: true, aim: { x: 266, y: 453 } }, 1 / 120); advance(game, .5);
  assert.ok(game.enemies[0].hp < 40); assert.equal(game.enemies[1].hp, 40);
  game.enemies[0].hp = 0; advance(game, 1.2);
  assert.equal(game.endless.focus, null); assert.ok(game.enemies[1].hp < 40);
  const airHp = game.enemies[1].hp;
  step(game, { markPressed: true, aim: { x: 1001, y: 553 } }, 1 / 120); advance(game, 1.2);
  assert.equal(game.enemies[2].hp, 40, 'a marker does not extend turret range');
  assert.ok(game.enemies[1].hp < airHp, 'the turret still uses a reachable target');
  const until = game.endless.focus.until; game.phase = 'paused'; advance(game, 8);
  assert.equal(game.endless.focus.until, until);
  game.phase = 'playing'; advance(game, 6); assert.equal(game.endless.focus, null);
});

test('breachers first join wave eighteen, remain on the ground and respect the live enemy cap', () => {
  for (const wave of [17, 18]) {
    const game = createGame(nightwatch); game.endless.wave = wave - 1; startWave(game);
    game.player.invincible = 1000; Object.assign(game.player, { x: 540, y: 324 });
    let appeared = false;
    for (let tick = 0; tick < 6000; tick++) {
      step(game, {}, 1 / 120);
      appeared ||= game.enemies.some(enemy => enemy.kind === 'sapper');
      assert.ok(game.enemies.filter(enemy => enemy.hp > 0).length <= 18);
      for (const enemy of game.enemies.filter(enemy => enemy.kind === 'sapper')) assert.equal(enemy.floor, 580);
    }
    assert.equal(appeared, wave >= 18);
  }
});


test('distant nightwatch runners and shield carriers approach while respecting ledges and barricades', () => {
  const game = createGame({ ...nightwatch, enemies: [
    { kind: 'runner', x: 40, floor: 580, hp: 100, interval: 100 },
    { kind: 'shield', x: 40, floor: 580, hp: 100, interval: 100 },
    { kind: 'shield', x: 245, floor: 480, hp: 100, interval: 100 },
  ] }, { coins: 100 });
  prepareShop(game, { x: 0 });
  for (let tier = 0; tier < 5; tier++) buildDefense(game, 'west-wall');
  game.phase = 'playing';
  Object.assign(game.player, { x: 950, y: 524, invincible: 100 });
  advance(game, 2);
  assert.ok(game.enemies[0].x > 180, 'even a far runner joins the assault');
  assert.ok(game.enemies[1].x > 100, 'the shield line advances slowly');
  advance(game, 8);
  assert.ok(game.enemies[1].x + game.enemies[1].w <= game.defenses[0].x);
  assert.ok(game.enemies[2].x + game.enemies[2].w <= 390, 'platform shields cannot walk into open air');
});
