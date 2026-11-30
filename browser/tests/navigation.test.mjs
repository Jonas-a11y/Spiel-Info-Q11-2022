import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters } from '../src/level.mjs';
import { createGame, step } from '../src/world.mjs';
import { currentObjective, navigationObjective, navigationPoints, fieldHint } from '../src/guidance.mjs';

test('marking a rescue leaves the main mission intact and returns to it after the rescue', () => {
  const game = createGame(chapters[3]);
  const main = currentObjective(game), rescue = navigationPoints(game).find(point => point.name === 'Schutzraum');
  game.waypoint = rescue.id;
  assert.equal(navigationObjective(game).label, 'UMWEG');
  assert.equal(navigationObjective(game).x, rescue.x);
  assert.deepEqual(currentObjective(game), main);
  game.player.x = rescue.x - game.player.w / 2; game.player.y = rescue.y + 30 - game.player.h;
  for (let tick = 0; tick < 150; tick++) step(game, { interactHeld: true }, 1 / 120);
  assert.equal(game.inventory.rescued, true);
  assert.equal(navigationPoints(game).find(point => point.id === rescue.id).done, true);
  assert.deepEqual(navigationObjective(game), main);
});

test('the route uses live cart positions and includes gates and guardians among required tasks', () => {
  const rail = createGame(chapters[2]);
  rail.stations[1].x += 240;
  assert.equal(navigationPoints(rail).find(point => point.name === 'Archivwagen').x, rail.stations[1].x);
  const coast = createGame(chapters[7]);
  const bridge = navigationPoints(coast).find(point => point.name === 'Hafenbrücke');
  assert.equal(bridge.group, 'required'); assert.equal(bridge.done, false);
  coast.devices[0].active = true;
  assert.equal(navigationPoints(coast).find(point => point.id === bridge.id).done, true);
  const boss = coast.enemies.find(enemy => enemy.boss);
  assert.equal(navigationPoints(coast).find(point => point.name === 'Wächter ausschalten').done, false);
  boss.hp = 0;
  assert.equal(navigationPoints(coast).find(point => point.name === 'Wächter ausschalten').done, true);
});

test('field guidance explains a stalled escort and a lift only while the situation applies', () => {
  const rail = createGame(chapters[2]), cart = rail.stations[1];
  cart.started = true;
  assert.match(fieldHint(rail)[1], /Archivwagen wartet/);
  rail.player.x = cart.x;
  assert.equal(fieldHint(rail), null);
  rail.player.y -= 200;
  assert.match(fieldHint(rail)[1], /Archivwagen wartet/, 'the cart also waits when Noa is too far above it');
  const archive = createGame(chapters[5]);
  archive.player.x = archive.lifts[0].x;
  assert.match(fieldHint(archive)[1], /ohne Strom/);
  archive.stations[0].active = true;
  assert.match(fieldHint(archive)[1], /automatisch/);
  archive.player.x = 4200; archive.breach = { opened: true };
  assert.match(fieldHint(archive)[1], /Wartungsstege/);
});
