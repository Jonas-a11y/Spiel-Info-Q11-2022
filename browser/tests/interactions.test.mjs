import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, respawn } from '../src/world.mjs';
import { buyItem } from '../src/arsenal.mjs';
import { chapterEnding } from '../src/story.mjs';
import { chapters } from '../src/level.mjs';

const floor = { x: 0, y: 460, w: 1200, h: 80 };
const fixture = overrides => ({ chapter: 1, width: 1200, height: 540, spawn: { x: 20, y: 404 },
  terrain: [floor], stations: [], enemies: [], coins: [], medkits: [], exit: { x: 1100, floor: 460 }, ...overrides });
const advance = (game, seconds, input = {}) => {
  for (let i = 0; i < Math.round(seconds * 120); i++) step(game, input, 1 / 120);
};
const workshop = { kind: 'workshop', x: 31, floor: 460 };

test('coins can be spent only in a workshop, without duplicate charges or free supplies', () => {
  const game = createGame(fixture({ devices: [workshop], coins: [[31, 430]] }), { coins: 3 });
  advance(game, .05);
  assert.equal(game.inventory.coins, 4);
  assert.equal(buyItem(game, 'loader'), false);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.phase, 'workshop');
  const time = game.time;
  advance(game, 3, { axis: 1 });
  assert.equal(game.time, time, 'shopping pauses the world');
  assert.equal(buyItem(game, 'heal'), false, 'full health must not consume money');
  assert.equal(buyItem(game, 'loader'), true);
  assert.equal(game.inventory.coins, 0);
  assert.equal(game.collected, 1, 'the chapter tally is independent of spending');
  assert.equal(buyItem(game, 'loader'), false);
  assert.equal(buyItem(game, 'filter'), false);
  assert.equal(game.inventory.coins, 0);
});

test('bandages restore four health up to the maximum and consume their price', () => {
  for (const health of [2, 6]) {
    const game = createGame(fixture({ devices: [workshop] }), { coins: 3 });
    game.player.health = health;
    step(game, { interactPressed: true }, 1 / 120);
    assert.equal(buyItem(game, 'heal'), true);
    assert.equal(game.player.health, Math.min(7, health + 4));
    assert.equal(game.inventory.coins, 0);
    assert.equal(buyItem(game, 'heal'), false);
    assert.equal(game.player.health, Math.min(7, health + 4));
  }
});

test('the bought loader finishes earlier while still waiting for its full reload', () => {
  const game = createGame(fixture({ devices: [workshop] }), { coins: 4 });
  step(game, { interactPressed: true }, 1 / 120);
  buyItem(game, 'loader'); game.phase = 'playing';
  step(game, { shootHeld: true, aim: { x: 900, y: 425 } }, 1 / 120);
  step(game, { reloadPressed: true }, 1 / 120);
  advance(game, .95); assert.equal(game.player.ammo, 3);
  advance(game, .15); assert.equal(game.player.ammo, 4);
});

test('filter, money and rescued people survive death and the next chapter', () => {
  const level = fixture({ radiation: [{ x: 0, y: 350, w: 200, h: 110, rate: 20 }] });
  const equipped = createGame(level, { coins: 3, filter: 2, rescued: true });
  const bare = createGame(level);
  advance(equipped, 2); advance(bare, 2);
  assert.ok(Math.abs(equipped.player.contamination - bare.player.contamination * .7) < .001);
  respawn(equipped);
  const next = createGame(chapters[3], equipped.inventory);
  assert.equal(next.inventory.coins, 3); assert.ok(next.inventory.filter && next.inventory.rescued);
  assert.equal(next.player.contamination, 0);
  assert.equal(createGame(chapters[3]).inventory.coins, 0, 'a directly selected chapter starts a fresh run');
});

test('a hand valve holds its progress on release and opens a real collision gate', () => {
  const gate = { x: 180, y: 0, w: 24, h: 460 };
  const game = createGame(fixture({ devices: [{ kind: 'valve', x: 31, floor: 460, duration: 1.6, gate, done: 'Offen' }] }));
  advance(game, .6, { interactHeld: true });
  advance(game, .6);
  assert.equal(game.devices[0].active, false);
  advance(game, 1.1, { interactHeld: true });
  assert.equal(game.devices[0].active, true);
  advance(game, 1.2, { axis: 1 });
  assert.ok(game.player.x > gate.x + gate.w);
  const closed = createGame(fixture({ devices: [{ kind: 'valve', x: 31, floor: 460, duration: 1.6, gate }] }));
  advance(closed, 1.2, { axis: 1 });
  assert.equal(closed.player.x + closed.player.w, gate.x);
});

test('the winch makes the harbor gap traversable only after lowering the bridge', () => {
  const level = fixture({ spawn: { x: 70, y: 404 }, terrain: [{ ...floor, w: 120 }, { ...floor, x: 300, w: 900 }],
    devices: [{ kind: 'winch', x: 81, floor: 460, duration: 2.2, done: 'Brücke unten',
      bridge: { x: 120, y: 460, w: 180, h: 12, oneWay: true } }] });
  const closed = createGame(level), opened = createGame(level);
  advance(closed, .9, { axis: 1 });
  assert.ok(closed.player.y > 460);
  advance(opened, 2.3, { interactHeld: true });
  advance(opened, 1.3, { axis: 1 });
  assert.ok(opened.player.x > 300);
  assert.equal(opened.player.y + opened.player.h, 460);
});

test('rescuing the shelter rewards once and changes the final response', () => {
  const game = createGame(fixture({ devices: [{ kind: 'rescue', x: 31, floor: 460, duration: 1.2, done: 'Gerettet', message: 'Danke!', speaker: 'ILA' }] }));
  advance(game, 1.3, { interactHeld: true });
  respawn(game); advance(game, 2, { interactHeld: true });
  assert.equal(game.inventory.coins, 3);
  assert.equal(game.journal.filter(entry => entry.speaker === 'ILA').length, 1);
  const savedEnding = chapterEnding(createGame(chapters.at(-1), game.inventory));
  const lonelyEnding = chapterEnding(createGame(chapters.at(-1)));
  assert.match(savedEnding, /Ila und die Kinder/);
  assert.match(lonelyEnding, /keine Antwort/);
});

test('the beacon needs a correct bearing held continuously until contact is established', () => {
  const game = createGame(fixture({ stations: [{ kind: 'beacon', x: 31, floor: 460, name: 'Linse', duration: 2.5, targetBearing: -.5 }] }));
  step(game, { interactPressed: true, interactHeld: true }, 1 / 120);
  advance(game, 3, { interactHeld: true });
  assert.equal(game.stations[0].active, false, 'holding a wrong bearing cannot complete the signal');
  for (let i = 0; i < 1200 && Math.abs(game.stations[0].bearing + .5) >= .08; i++) step(game, {}, 1 / 120);
  step(game, { interactPressed: true, interactHeld: true }, 1 / 120);
  advance(game, 1.5, { interactHeld: true });
  assert.equal(game.stations[0].active, false);
  advance(game, 1.1, { interactHeld: true });
  assert.equal(game.stations[0].active, true);
});

test('a shield blocks frontal fire but exposes the guard during the attack warning', () => {
  const game = createGame(fixture({ enemies: [{ kind: 'shield', x: 180, floor: 460, hp: 3, interval: 3.1 }] }));
  const firing = { shootHeld: true, aim: { x: 192, y: 425 } };
  advance(game, .8, firing);
  assert.equal(game.enemies[0].hp, 3);
  assert.ok(game.events.some(event => event.type === 'blocked'));
  advance(game, 1.4, firing);
  assert.ok(game.enemies[0].hp < 3);
});
