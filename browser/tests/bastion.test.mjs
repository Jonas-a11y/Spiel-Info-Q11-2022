import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop } from '../src/arsenal.mjs';
import { buildDefense } from '../src/defenses.mjs';

const advance = (game, seconds, input = {}) => { for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(game, input, 1 / 120); };
function arena(site = 'west-tower') {
  const game = createGame({ ...nightwatch, enemies: [{ kind: 'bastion', boss: true, x: 80, floor: 580, hp: 200, interval: 3 }] }, { coins: 100 });
  const enemies = game.enemies; prepareShop(game, { x: 0 });
  if (site) buildDefense(game, site);
  startWave(game); game.enemies = enemies; game.endless.spawnClock = 1000;
  Object.assign(game.player, { x: 230, y: 524, invincible: 0 });
  return game;
}

test('the bastion locks a built site, opens its core, pauses the telegraph and disables only temporarily', () => {
  const game = arena(), boss = game.enemies[0], tower = game.defenses[2];
  advance(game, 1.3); assert.equal(boss.pattern, 'lockdown'); assert.ok(boss.exposed > 0);
  assert.equal(boss.lockTarget.id, tower.id); assert.ok(!tower.jammed);
  const warning = boss.warning; game.phase = 'paused'; advance(game, 5); assert.equal(boss.warning, warning);
  game.phase = 'playing'; game.player.x = 600; advance(game, 2.4);
  assert.equal(boss.lockTarget.id, tower.id, 'the marker does not follow Noa');
  assert.ok(tower.jammed);
  advance(game, 3.7); assert.ok(tower.jammed);
  advance(game, .4); assert.ok(!tower.jammed, 'the tower recovers without payment');
  tower.disabledUntil = game.time + 10; startWave(game); step(game, {}, 1 / 120);
  assert.ok(!tower.jammed, 'a new wave clears a previous siege disruption');
});

test('ordinary weapon hits can interrupt a bastion charge; slow keeps the core open until the delayed attack', () => {
  const game = arena(), boss = game.enemies[0];
  boss.hp = boss.maxHp = 80;
  advance(game, 1.3);
  const health = boss.hp;
  advance(game, 1.5, { shootHeld: true, aim: { x: boss.x + boss.w / 2, y: boss.y + 30 } });
  assert.ok(boss.hp < health); assert.equal(boss.warning, 0);
  assert.ok(game.events.some(event => event.type === 'shatter'));
  advance(game, 1); assert.ok(!game.defenses[2].jammed);
  const slowed = arena(), enemy = slowed.enemies[0]; advance(slowed, 1.3); enemy.slow = 10;
  advance(slowed, 3); assert.ok(enemy.warning > 0); assert.ok(enemy.exposed > 0);
});

test('EMP cancels the marked attack and wall attacks deal damage once after their warning', () => {
  const game = arena('west-wall'), boss = game.enemies[0];
  advance(game, 1.3); step(game, { pulsePressed: true }, 1 / 120);
  assert.equal(boss.warning, 0); assert.ok(boss.stun > 0);
  advance(game, 2.5); assert.equal(game.defenses[0].hp, 10);
  const direct = arena('west-wall'); direct.enemies[0].damage = 2; advance(direct, 3.5);
  assert.equal(direct.defenses[0].hp, 10, 'no early damage');
  advance(direct, .2); assert.equal(direct.defenses[0].hp, 0);
  const effects = direct.events.filter(event => event.type === 'warden-slam').length;
  advance(direct, .2); assert.equal(direct.events.filter(event => event.type === 'warden-slam').length, effects);
});

test('a bastion without any buildings uses a dodgeable mortar attack and remains beatable', () => {
  const game = arena(null), boss = game.enemies[0];
  advance(game, 1.3); assert.equal(boss.pattern, 'mortar');
  assert.ok(boss.markers.length);
  game.player.x = 600; advance(game, 1.2); assert.ok(boss.exposed > 0);
  assert.ok(game.bullets.some(bullet => bullet.enemy && bullet.blast));
  advance(game, 1); assert.equal(game.player.health, 7);
});

test('a bastion rotates through all surviving buildings instead of alternating between the same two walls', () => {
  const game = arena(), boss = game.enemies[0];
  prepareShop(game, { x: 0 });
  for (const id of ['west-wall', 'east-wall', 'east-tower']) buildDefense(game, id);
  game.phase = 'playing'; game.player.invincible = 100;
  boss.hp = boss.maxHp = 1000;
  const marked = new Set();
  for (let tick = 0; tick < 120 * 70 && marked.size < 4; tick++) {
    step(game, {}, 1 / 120);
    if (boss.warning > 0 && boss.pattern === 'lockdown') marked.add(boss.lockTarget.id);
  }
  assert.equal([...marked][0], 'west-tower', 'equally upgraded towers are threatened first');
  assert.equal(marked.size, 4);
});
