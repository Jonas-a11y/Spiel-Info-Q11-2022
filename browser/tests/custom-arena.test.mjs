import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newArena, parseArena, validateArena, customArenaLevel } from '../src/custom-arena.mjs';
import { createGame, step } from '../src/world.mjs';
import { startWave } from '../src/endless.mjs';
import { arenaForWave } from '../src/nightwatch-arenas.mjs';
import { createNightwatchPilot } from './nightwatch-pilot.mjs';

test('a shared arena keeps its authored geometry, theme and build sites across wave rotations', () => {
  const draft = newArena('dock'); draft.name = 'Die zweite Insel'; draft.author = 'Noa';
  draft.platforms.push({ kind: 'roof', x: 420, y: 480, w: 120 }, { kind: 'deck', x: 680, y: 360, w: 100 });
  draft.sites.find(site => site.id === 'east-tower').x = 720;
  draft.sites.find(site => site.id === 'east-tower').floor = 360;
  const shared = parseArena(JSON.stringify(draft)), level = customArenaLevel(shared);
  const game = createGame(level);
  for (const wave of [1, 6, 11, 26]) {
    game.endless.wave = wave - 1; startWave(game);
    assert.equal(arenaForWave(wave, level).name, draft.name);
    assert.equal(arenaForWave(wave, level).music, 'night-dock');
    assert.equal(game.terrain.length, 6);
    assert.ok(game.terrain.some(rect => rect.x === 680 && rect.y === 360 && rect.oneWay));
    assert.equal(game.defenses.find(site => site.id === 'east-tower').y, 308);
    assert.equal(game.player.x, 540);
  }
  assert.deepEqual(parseArena(JSON.stringify(shared)), draft);
});

test('import rejects malformed, oversized and obstructed arenas and discards executable or unrecognized fields', () => {
  for (const text of ['null', '[]', '{', ' '.repeat(32769), JSON.stringify({ ...newArena(), version: 99 })]) assert.throws(() => parseArena(text));
  for (const part of [
    { kind: 'roof', x: 220, y: 440, w: 80 },
    { kind: 'deck', x: -20, y: 300, w: 80 },
    { kind: 'roof', x: 440, y: 520, w: 80 },
    { kind: 'deck', x: 400, y: 300, w: 999 },
  ]) assert.throws(() => validateArena({ ...newArena(), platforms: [part] }));
  const floating = newArena(); floating.sites[2].floor = 300; assert.throws(() => validateArena(floating), /festen Stand/);
  const blocked = newArena(); blocked.sites[0].x = 540; assert.throws(() => validateArena(blocked), /Noas Start/);
  const duplicate = newArena(); duplicate.sites[1] = duplicate.sites[0]; assert.throws(() => validateArena(duplicate));
  const raw = { ...newArena(), script: 'alert(1)', background: 'https://example.invalid/tracker.png' };
  assert.deepEqual(parseArena(JSON.stringify(raw)), newArena());
});

test('the empty plan and both shareable example arenas support all three real radio objectives', () => {
  const drafts = [newArena(), ...['kreuzfeuer', 'signalbruecke'].map(name => parseArena(readFileSync(new URL('../arenas/' + name + '.flucht-arena.json', import.meta.url), 'utf8')))];
  for (const draft of drafts) for (const wave of [1, 2, 3]) {
    const game = createGame(customArenaLevel(draft)); game.endless.wave = wave - 1; startWave(game); game.endless.spawnClock = 1000;
    const pilot = createNightwatchPilot(game);
    for (let tick = 0; tick < 35 * 120 && !game.endless.operation.complete; tick++) step(game, pilot(game), 1 / 120);
    assert.ok(game.endless.operation.complete, draft.name + ' / radio objective ' + wave);
  }
});
