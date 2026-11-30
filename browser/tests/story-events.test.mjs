import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, respawn } from '../src/world.mjs';
import { currentObjective, fieldHint } from '../src/guidance.mjs';

const level = { chapter: 1, width: 1200, height: 540, spawn: { x: 20, y: 404 },
  terrain: [{ x: 0, y: 460, w: 1200, h: 80 }], stations: [], enemies: [], coins: [], medkits: [],
  exit: { x: 1100, floor: 460 }, exitName: 'AUFZUG' };
const advance = (game, seconds, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 120); i++) step(game, input, 1 / 120);
};

test('a breach warns before exposing the corridor, pauses, and persists after respawn', () => {
  const game = createGame({ ...level, breach: { station: 0, warning: 3.5 },
    stations: [{ x: 31, floor: 460, name: 'Archiv' }],
    radiation: [{ x: 0, y: 350, w: 200, h: 110, rate: 35, afterBreach: true }] });
  advance(game, 5);
  assert.equal(game.player.contamination, 0, 'the corridor is safe before the archive activates');
  step(game, { interactPressed: true }, 1 / 120);
  assert.match(game.notice.text, /HÜLLENBRUCH DROHT/);
  advance(game, 3.4);
  assert.equal(game.player.contamination, 0, 'the full warning is harmless');
  game.phase = 'paused';
  advance(game, 20);
  game.phase = 'playing';
  assert.equal(game.breach.opened, false);
  advance(game, .3);
  assert.ok(game.player.contamination > 0);
  assert.equal(game.events.filter(event => event.type === 'breach').length, 1);
  respawn(game);
  advance(game, .3);
  assert.ok(game.player.contamination > 0, 'respawn does not undo the broken containment');
  assert.equal(game.events.filter(event => event.type === 'breach').length, 1);
});

test('a nearby clue is recorded once even while another transmission is playing', () => {
  const game = createGame({ ...level, radio: [[0, 'An earlier message']],
    clues: [{ x: 220, floor: 460, name: 'Miras Schal', speaker: 'NOA', message: 'Mira war hier.' }] });
  advance(game, .1);
  assert.equal(game.clues[0].found, false);
  advance(game, .8, { axis: 1 });
  assert.equal(game.radio.text, 'An earlier message');
  assert.ok(game.journal.some(entry => entry.text === 'Mira war hier.'), 'the find is already readable in the journal');
  respawn(game);
  advance(game, .8, { axis: 1 });
  advance(game, 8);
  assert.equal(game.journal.filter(entry => entry.text === 'Mira war hier.').length, 1);
  assert.equal(game.radio.text, 'Mira war hier.');
});

test('guidance follows the required cell, its relay, then the exit', () => {
  const game = createGame({ ...level, cells: [[110, 430]],
    stations: [{ x: 220, floor: 460, name: 'Relais', kind: 'cell' }] });
  assert.equal(currentObjective(game).label, 'ZELLE');
  assert.equal(fieldHint(game)[0], 'A / D');
  advance(game, .6, { axis: 1 });
  assert.equal(currentObjective(game).x, 220);
  assert.match(currentObjective(game).text, /Relais versorgen/);
  advance(game, .3, { axis: 1 });
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(currentObjective(game).label, 'AUSGANG');
  assert.equal(currentObjective(game).text, 'AUFZUG erreichen');
});

test('uplink guidance distinguishes holding the connection from returning to range', () => {
  const game = createGame({ ...level, enemies: [],
    stations: [{ x: 31, floor: 460, name: 'Uplink', kind: 'defend', duration: 12 }] });
  step(game, { interactPressed: true }, 1 / 120);
  assert.match(currentObjective(game).text, /Position halten/);
  advance(game, 1, { axis: 1 });
  assert.match(currentObjective(game).text, /pausiert/);
  assert.equal(currentObjective(game).x, 31);
});
