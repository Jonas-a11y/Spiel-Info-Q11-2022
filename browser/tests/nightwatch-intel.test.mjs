import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave, wavePlan, waveRoster } from '../src/endless.mjs';
import { enemyNotes } from '../src/bestiary.mjs';
import { operationTarget, operationInstruction } from '../src/nightwatch-ops.mjs';
import { currentObjective } from '../src/guidance.mjs';

const advance = (game, seconds, input = {}) => { for (let tick = 0; tick < Math.round(seconds * 120); tick++) step(game, input, 1 / 120); };

test('the objective points toward an active siege boss while preserving the wave count', () => {
  const game = createGame({ ...nightwatch, enemies: [
    { kind: 'soldier', x: 180, floor: 580, hp: 3 },
    { kind: 'bastion', boss: true, x: 980, floor: 580, hp: 80 },
  ] });
  const boss = game.enemies[1]; game.endless.wave = 25; game.endless.total = game.endless.spawned = 2;
  boss.spawnAt = 1;
  assert.equal(currentObjective(game).label, 'WELLE 25', 'the warning marker precedes boss guidance');
  game.time = 1;
  assert.equal(currentObjective(game).label, 'BASTION');
  assert.equal(currentObjective(game).x, boss.x + boss.w / 2);
  assert.equal(currentObjective(game).text, 'Welle 25 · 2 Gegner');
  boss.hp = 0;
  assert.equal(currentObjective(game).label, 'WELLE 25');
  assert.equal(currentObjective(game).text, 'Welle 25 · 1 Gegner');
});

test('workshop intelligence describes the actual incoming machines including reinforcements and the final boss', () => {
  for (const wave of [1, 6, 8, 11, 18, 20, 25, 28, 35, 38, 40]) {
    const game = createGame(nightwatch), roster = waveRoster(wavePlan(wave));
    if (wave === 28 || wave === 38) assert.equal(wavePlan(wave).id, 'support');
    game.endless.wave = wave - 1; startWave(game);
    game.player.invincible = 1000;
    for (let tick = 0; tick < 12000 && game.phase === 'playing'; tick++) {
      for (const enemy of game.enemies) enemy.hp = 0;
      step(game, {}, 1 / 120);
    }
    const arrived = new Map();
    for (const enemy of game.enemies) arrived.set(enemy.kind, (arrived.get(enemy.kind) || 0) + 1);
    assert.equal(game.phase, 'workshop');
    assert.deepEqual(arrived, roster, 'forecast of wave ' + wave);
    assert.equal(enemyNotes(new Set(roster.keys())).length, roster.size, 'every machine has counterplay advice');
    if (wave % 5 === 0) assert.equal(roster.get(wave >= 25 && wave % 10 === 5 ? 'bastion' : 'warden'), 1);
  }
});

test('late relay jobs need both platforms in sequence, preserve completed links and award one rescue', () => {
  const game = createGame(nightwatch, { coins: 100 });
  game.endless.wave = 15; startWave(game); game.endless.spawnClock = 1000;
  const job = game.endless.operation, first = operationTarget(job);
  assert.equal(job.relayCount, 2);
  Object.assign(game.player, { x: first.x - 11, y: job.floor - 56 });
  advance(game, 2.6, { interactHeld: true });
  assert.equal(job.linked, 1); assert.equal(job.complete, false); assert.equal(game.endless.rescued, 0);
  const second = operationTarget(job); assert.notEqual(first.x, second.x);
  assert.ok(operationInstruction(job).includes('1/2'));
  advance(game, 3, { interactHeld: true }); assert.equal(job.progress, 0, 'remaining at the first relay cannot finish the second');
  Object.assign(game.player, { x: second.x - 11, y: job.floor - 56, vx: 0, vy: 0 });
  advance(game, 1, { interactHeld: true });
  const progress = job.progress; game.phase = 'paused'; advance(game, 5, { interactHeld: true });
  assert.equal(job.progress, progress);
  game.phase = 'playing'; advance(game, 1.6, { interactHeld: true });
  assert.equal(job.linked, 2); assert.equal(job.complete, true); assert.equal(game.endless.rescued, 1);
  advance(game, 3, { interactHeld: true }); assert.equal(game.endless.rescued, 1);
  game.endless.spawned = game.endless.total; step(game, {}, 1 / 120);
  assert.equal(game.phase, 'workshop'); assert.equal(game.inventory.coins, 153, 'two linked relays include the four-coin route bonus');
});
