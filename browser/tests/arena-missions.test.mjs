import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newArena, newArenaWave, validateArena, parseArena, customArenaLevel } from '../src/custom-arena.mjs';
import { parseArenaLibrary, putArena } from '../src/arena-library.mjs';
import { createGame, step } from '../src/world.mjs';
import { startWave, waveRoster, wavePlan } from '../src/endless.mjs';
import { prepareShop } from '../src/arsenal.mjs';
import { buildDefense, specializeTower } from '../src/defenses.mjs';
import { buyResearch } from '../src/nightwatch-upgrades.mjs';
import { selectContract, conditionForWave } from '../src/nightwatch-conditions.mjs';
import { currentObjective } from '../src/guidance.mjs';
import { createNightwatchPilot } from './nightwatch-pilot.mjs';

test('authored waves spawn their forecast, use the selected weather and finish after their last boss', () => {
  const arena = newArena(); arena.mission.waves = [
    { ...newArenaWave(), formation: 'support', count: 9, pressure: 2, weather: 'storm', message: 'Das Boot braucht Deckung.' },
    { ...newArenaWave(), formation: 'bastion', count: 4, pressure: 1 },
  ];
  const game = createGame(customArenaLevel(arena), { coins: 120 });
  for (let wave = 1; wave <= 2; wave++) {
    startWave(game); game.player.invincible = 100;
    const actual = new Map(), seen = new Set(), expected = waveRoster(wavePlan(wave, 'lure', game.level));
    assert.equal(game.endless.plan.contract.id, 'steady');
    assert.equal(game.endless.weather.id, wave === 1 ? 'storm' : 'clear');
    for (let tick = 0; tick < 6000 && game.phase === 'playing'; tick++) {
      step(game, {}, 1 / 120);
      for (const enemy of game.enemies) if (!seen.has(enemy)) { seen.add(enemy); actual.set(enemy.kind, (actual.get(enemy.kind) || 0) + 1); enemy.hp = 0; }
    }
    assert.deepEqual(actual, expected);
    assert.equal(game.phase, wave === 1 ? 'workshop' : 'complete');
  }
  assert.equal(game.endless.cleared, 2); assert.equal(game.endless.cores, 1);
  const time = game.time; step(game, {}, 5); assert.equal(game.time, time, 'a completed mission stays finished');
  assert.ok(game.events.some(event => event.type === 'complete'));
});

test('short authored missions offer all blueprints while keeping purchases and contracts constrained', () => {
  const arena = newArena(); arena.mission.waves = [newArenaWave()];
  const game = createGame(customArenaLevel(arena), { coins: 120 }); prepareShop(game, { x: 0 });
  buildDefense(game, 'west-tower'); buildDefense(game, 'west-tower');
  const before = game.inventory.coins; assert.ok(specializeTower(game, 'west-tower', 'induction')); assert.equal(game.inventory.coins, before - 8);
  assert.ok(buyResearch(game, 'overdrive'));
  assert.equal(selectContract(game, 'lure'), false);
  assert.equal(game.endless.cleared, 0, 'opening blueprints does not fake cleared waves');
});

test('required rescue objectives keep cleared arenas open and complete through real movement and interaction', () => {
  const arena = newArena(); arena.mission.waves = Array.from({ length: 3 }, () => ({ ...newArenaWave(), count: 4, rescueRequired: true }));
  const game = createGame(customArenaLevel(arena));
  for (let wave = 1; wave <= 3; wave++) {
    startWave(game);
    for (let tick = 0; tick < 1000 && game.endless.spawned < game.endless.total; tick++) {
      step(game, {}, 1 / 120); for (const enemy of game.enemies) enemy.hp = 0;
    }
    step(game, {}, 1 / 120);
    assert.equal(game.phase, 'playing'); assert.equal(game.endless.cleared, wave - 1);
    assert.equal(currentObjective(game).label, 'FUNKZIEL');
    assert.match(currentObjective(game).text, /Gegner besiegt/);
    const pilot = createNightwatchPilot(game);
    for (let tick = 0; tick < 35 * 120 && game.phase === 'playing'; tick++) step(game, pilot(game), 1 / 120);
    assert.equal(game.phase, wave === 3 ? 'complete' : 'workshop');
    assert.equal(game.endless.rescued, wave);
  }
});

test('arena files preserve new scenery and missions, upgrade real version-one files and reject unsafe plans', () => {
  for (const name of ['letzter-anleger', 'funkschatten', 'morgenlinie']) {
    const arena = parseArena(readFileSync(new URL('../arenas/' + name + '.flucht-arena.json', import.meta.url), 'utf8'));
    assert.ok(arena.props.length > 0); assert.ok(arena.mission.waves.length >= 3);
    assert.deepEqual(parseArena(JSON.stringify(arena)), arena);
    assert.equal(conditionForWave(1, customArenaLevel(arena)).id, arena.mission.waves[0].weather);
  }
  const old = parseArena(readFileSync(new URL('../arenas/kreuzfeuer.flucht-arena.json', import.meta.url), 'utf8'));
  assert.equal(old.version, 2); assert.deepEqual(old.mission.waves, []); assert.equal(old.mission.startCoins, 12);
  for (const edit of [
    arena => arena.mission.waves.push({ ...newArenaWave(), count: 4000 }),
    arena => arena.mission.waves.push({ ...newArenaWave(), weather: 'script' }),
    arena => arena.mission.waves.push({ ...newArenaWave(), pressure: 99 }),
    arena => arena.mission.waves.push({ ...newArenaWave(), rescueRequired: 'yes' }),
    arena => arena.props.push({ kind: 'remote-image', x: 100, y: 400 }),
    arena => arena.platforms.push({ kind: 'deck', x: 100, y: 280, w: 100 }),
  ]) { const arena = newArena(); edit(arena); assert.throws(() => validateArena(arena)); }
});

test('the local arena library updates one entry, preserves copies and rejects duplicate identities or overflow', () => {
  const arena = newArena(); let entries = putArena([], arena, 'one', 1);
  entries = putArena(entries, { ...arena, name: 'Variante' }, 'two', 2);
  const updated = putArena(entries, { ...arena, name: 'Neue Fassung' }, 'one', 3);
  assert.equal(entries[0].arena.name, arena.name); assert.equal(updated.length, 2); assert.equal(updated[1].arena.name, 'Variante');
  assert.deepEqual(parseArenaLibrary(JSON.stringify({ version: 1, entries: updated })), updated);
  assert.throws(() => parseArenaLibrary(JSON.stringify({ version: 1, entries: [updated[0], updated[0]] })));
  assert.throws(() => parseArenaLibrary('null'));
  for (let i = 2; i < 24; i++) entries = putArena(entries, arena, 'entry-' + i, i);
  assert.throws(() => putArena(entries, arena, 'overflow', 25), /voll/);
  assert.equal(putArena(entries, { ...arena, name: 'Überarbeitet' }, 'one', 26).length, 24);
});
