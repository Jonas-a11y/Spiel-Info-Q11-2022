import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, respawn, exitReady } from '../src/world.mjs';

function fixture(overrides = {}) {
  return { width: 1200, height: 540, spawn: { x: 20, y: 404 },
    terrain: [{ x: 0, y: 460, w: 1200, h: 80, oneWay: false }],
    stations: [], enemies: [], coins: [], medkits: [], exit: { x: 1100, floor: 460 },
    ...overrides };
}

function advance(game, seconds, input = {}, rate = 120) {
  for (let i = 0; i < Math.round(seconds * rate); i++) step(game, input, 1 / rate);
}

function walkTo(game, x) {
  for (let i = 0; i < 2400; i++) {
    const gap = x - game.player.x - game.player.w / 2;
    if (Math.abs(gap) < 2) return;
    step(game, { axis: Math.sign(gap) }, 1 / 120);
  }
  assert.fail('Ziel konnte nicht erreicht werden: ' + x);
}

test('movement stops at a wall and friction stops released movement', () => {
  const level = fixture();
  level.terrain.push({ x: 220, y: 300, w: 30, h: 160 });
  const game = createGame(level);
  advance(game, 2, { axis: 1 });
  assert.equal(game.player.x + game.player.w, 220);
  advance(game, 0.3, { axis: -1 });
  advance(game, 0.3);
  const stopped = game.player.x;
  advance(game, 1);
  assert.equal(game.player.x, stopped);
  assert.ok(stopped < 180);
});

test('a jump pressed shortly before landing is buffered', () => {
  const game = createGame(fixture({ spawn: { x: 20, y: 380 } }));
  advance(game, 0.12);
  step(game, { jumpPressed: true, jumpHeld: true }, 1 / 120);
  advance(game, 0.28, { jumpHeld: true });
  assert.ok(game.player.y < 340, 'the player should already be airborne again');
});

test('a jump shortly after leaving a ledge still works', () => {
  const game = createGame(fixture({ spawn: { x: 88, y: 404 },
    terrain: [{ x: 0, y: 460, w: 120, h: 80 }] }));
  advance(game, 0.23, { axis: 1 });
  assert.ok(game.player.x > 120);
  step(game, { axis: 1, jumpPressed: true, jumpHeld: true }, 1 / 120);
  advance(game, 0.15, { axis: 1, jumpHeld: true });
  assert.ok(game.player.y < 350);
});

test('crouching under a roof cannot force the player to stand through it', () => {
  const level = fixture();
  level.terrain.push({ x: 80, y: 400, w: 100, h: 30 });
  const game = createGame(level);
  advance(game, 0.02);
  advance(game, 1, { axis: 1, crouch: true });
  advance(game, 0.2);
  assert.equal(game.player.h, 30);
  assert.equal(game.player.y + game.player.h, 460);
  advance(game, 1.6, { axis: 1 });
  assert.equal(game.player.h, 56);
  assert.ok(game.player.x > 180);
});

test('ascending thin stair steps remain walkable', () => {
  const terrain = [{ x: 0, y: 460, w: 1200, h: 80 }];
  for (let i = 0; i < 12; i++) terrain.push({ x: 80 + i * 15, y: 455 - i * 5, w: 15, h: 5, oneWay: true });
  const game = createGame(fixture({ terrain }));
  advance(game, 1, { axis: 1 });
  assert.ok(game.player.x > 180);
  assert.ok(game.player.y + game.player.h < 425);
});

test('dropping through a thin platform lands on the solid floor below', () => {
  const game = createGame(fixture({ spawn: { x: 20, y: 264 }, terrain: [
    { x: 0, y: 320, w: 400, h: 5, oneWay: true }, { x: 0, y: 460, w: 1200, h: 80 },
  ] }));
  advance(game, .02);
  step(game, { dropPressed: true }, 1 / 120);
  advance(game, .7);
  assert.equal(game.player.y + game.player.h, 460);
  step(game, { dropPressed: true }, 1 / 120);
  advance(game, .3);
  assert.equal(game.player.y + game.player.h, 460, 'solid ground remains solid');
});

test('fast projectiles hit a thin wall before the enemy behind it', () => {
  const level = fixture({ enemies: [{ x: 240, floor: 460, hp: 1, interval: 100 }] });
  const wall = { x: 150, y: 350, w: 2, h: 110 };
  const blocked = createGame({ ...level, terrain: [...level.terrain, wall] });
  const clear = createGame(level);
  for (const game of [blocked, clear]) advance(game, 0.6, { shootHeld: true, aim: { x: 260, y: 425 } }, 30);
  assert.equal(blocked.enemies[0].hp, 1);
  assert.equal(clear.enemies[0].hp, 0);
});

test('four shots trigger an automatic reload and pause freezes the simulation', () => {
  const game = createGame(fixture());
  advance(game, 0.7, { shootHeld: true, aim: { x: 1000, y: 425 } });
  assert.equal(game.player.ammo, 0);
  assert.ok(game.player.reload > 0);
  game.phase = 'paused';
  const pausedTime = game.time;
  const pausedReload = game.player.reload;
  advance(game, 2, { axis: 1 });
  assert.equal(game.time, pausedTime);
  assert.equal(game.player.reload, pausedReload);
  game.phase = 'playing';
  advance(game, 1.3);
  assert.equal(game.player.ammo, 4);
  assert.equal(game.player.reload, 0);
});

test('enemy fire is telegraphed before the player can be hit', () => {
  const game = createGame(fixture({ enemies: [{ x: 180, floor: 460, hp: 3, interval: 0.1 }] }));
  advance(game, 1.3);
  assert.ok(game.enemies[0].warning > 0);
  assert.equal(game.bullets.length, 0);
  advance(game, 4.7);
  assert.ok(game.player.health < 7);
});

test('a hit protects for 0.65 seconds before another hit can deal damage', () => {
  const game = createGame(fixture());
  const hit = () => {
    game.bullets.push({ x: game.player.x + 10, y: game.player.y + 20, vx: 0, vy: 0, enemy: true, life: 1 });
    step(game, {}, 1 / 120);
  };
  hit(); assert.equal(game.player.health, 6);
  advance(game, .3); hit(); assert.equal(game.player.health, 6);
  advance(game, .3); hit(); assert.equal(game.player.health, 6);
  advance(game, .05); hit(); assert.equal(game.player.health, 5);
});

test('a wounded guardian warns before firing a spread volley', () => {
  const game = createGame(fixture({ enemies: [{ x: 400, floor: 460, hp: 6, interval: 20, boss: true }] }));
  advance(game, 1.3, { shootHeld: true, aim: { x: 430, y: 420 } });
  assert.ok(game.enemies[0].hp <= 3);
  assert.ok(game.enemies[0].warning > 0);
  assert.equal(game.bullets.filter(bullet => bullet.enemy).length, 0);
  advance(game, .85);
  const volley = game.bullets.filter(bullet => bullet.enemy);
  assert.equal(volley.length, 3);
  assert.ok(Math.max(...volley.map(b => b.vy)) - Math.min(...volley.map(b => b.vy)) > 100,
    'the volley must cover three distinct directions');
});

test('respawning at an activated station preserves campaign progress', () => {
  const game = createGame(fixture({ stations: [{ x: 161, floor: 460, name: 'Station' }],
    coins: [[161, 430]], enemies: [{ x: 500, floor: 460, hp: 3, interval: 0.1 }] }));
  walkTo(game, 161);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.stations[0].active, true);
  assert.equal(game.collected, 1);
  advance(game, 20);
  assert.equal(game.phase, 'dead');
  respawn(game);
  assert.equal(game.phase, 'playing');
  assert.equal(game.player.health, 7);
  assert.equal(game.player.x, 150);
  assert.equal(game.stations[0].active, true);
  assert.equal(game.collected, 1);
});

test('the exit requires all stations and the gate guardian', () => {
  const game = createGame(fixture({
    stations: [90, 190, 290].map(x => ({ x, floor: 460, name: 'Station' })),
    enemies: [{ x: 360, floor: 460, hp: 2, interval: 100, boss: true }],
    exit: { x: 470, floor: 460 },
  }));
  walkTo(game, 470);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.phase, 'playing');
  assert.equal(exitReady(game), false);
  for (const x of [90, 190, 290]) {
    walkTo(game, x);
    step(game, { interactPressed: true }, 1 / 120);
  }
  walkTo(game, 470);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(exitReady(game), false);
  advance(game, 0.7, { shootHeld: true, aim: { x: 390, y: 425 } });
  assert.equal(exitReady(game), true);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.phase, 'complete');
});

test('a dash crosses open ground, respects its cooldown and stops at walls', () => {
  const open = createGame(fixture());
  advance(open, .02);
  step(open, { dashPressed: true, axis: 1 }, 1 / 120);
  advance(open, .15, { axis: 1 });
  assert.ok(open.player.x > 105);
  const before = open.player.x;
  step(open, { dashPressed: true }, 1 / 120);
  assert.ok(open.player.x - before < 5, 'the second dash must wait for its cooldown');
  const blocked = createGame(fixture({ terrain: [
    { x: 0, y: 460, w: 1200, h: 80 }, { x: 80, y: 300, w: 4, h: 160 },
  ] }));
  step(blocked, { dashPressed: true, axis: 1 }, 1 / 120);
  advance(blocked, .2, { axis: 1 });
  assert.equal(blocked.player.x + blocked.player.w, 80);
});

test('manual reload fills a partly used cylinder only after finishing', () => {
  const game = createGame(fixture());
  step(game, { shootHeld: true, aim: { x: 900, y: 425 } }, 1 / 120);
  step(game, { reloadPressed: true }, 1 / 120);
  advance(game, 1);
  assert.equal(game.player.ammo, 3);
  advance(game, .3);
  assert.equal(game.player.ammo, 4);
});

test('a relay requires a collected cell and consumes it once', () => {
  const game = createGame(fixture({ cells: [[110, 430]],
    stations: [{ x: 220, floor: 460, name: 'Relais', kind: 'cell' }] }));
  walkTo(game, 220);
  assert.equal(game.carried, 1);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.stations[0].active, true);
  assert.equal(game.carried, 0);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.carried, 0);
  const empty = createGame(fixture({ stations: [{ x: 31, floor: 460, name: 'Relais', kind: 'cell' }] }));
  step(empty, { interactPressed: true }, 1 / 120);
  assert.equal(empty.stations[0].active, false);
});

test('an uplink pauses away from the terminal and becomes a checkpoint on completion', () => {
  const game = createGame(fixture({ stations: [{ x: 31, floor: 460, name: 'Uplink', kind: 'defend', duration: 3 }] }));
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.stations[0].active, false);
  advance(game, .3);
  walkTo(game, 250);
  const progress = game.stations[0].progress;
  advance(game, .5);
  assert.equal(game.stations[0].progress, progress);
  walkTo(game, 31);
  advance(game, 3);
  assert.equal(game.stations[0].active, true);
  respawn(game);
  assert.equal(game.player.x, 20);
  assert.equal(game.stations[0].active, true);
});

test('a powered lift carries its passenger in both directions and freezes during pause', () => {
  const game = createGame(fixture({ spawn: { x: 30, y: 404 },
    stations: [{ x: 31, floor: 460, name: 'Power' }],
    lifts: [{ x: 10, y: 460, top: 250, bottom: 460, w: 100, h: 12, period: 8, poweredBy: 0 }],
  }));
  advance(game, 1);
  assert.equal(game.player.y + game.player.h, 460, 'no movement without power');
  step(game, { interactPressed: true }, 1 / 120);
  advance(game, 3.3);
  assert.ok(Math.abs(game.player.y + game.player.h - 250) < 1);
  game.phase = 'paused';
  const y = game.player.y;
  advance(game, 2);
  assert.equal(game.player.y, y);
  game.phase = 'playing';
  advance(game, 4);
  assert.equal(game.player.y + game.player.h, 460);
});

test('steam warns without damage, burns while active and stops after shutdown', () => {
  const game = createGame(fixture({ stations: [{ x: 31, floor: 460, name: 'Valve' }],
    hazards: [{ x: 15, y: 390, w: 60, h: 70, period: 4, offset: 0, offWhen: 0 }] }));
  advance(game, 2.7);
  assert.equal(game.hazards[0].state, 1);
  assert.equal(game.player.health, 7);
  advance(game, .5);
  assert.equal(game.hazards[0].state, 2);
  assert.equal(game.player.health, 6);
  step(game, { interactPressed: true }, 1 / 120);
  advance(game, 8);
  assert.equal(game.hazards[0].state, 0);
  assert.equal(game.player.health, 7);
});

test('mission dialogue waits for the current transmission and remains in the journal', () => {
  const game = createGame(fixture({ radio: [[0, 'First transmission', 'NOA']],
    stations: [{ x: 31, floor: 460, name: 'Archive', message: 'Second transmission', speaker: 'MIRA' }] }));
  step(game, {}, 1 / 120);
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.radio.text, 'First transmission');
  advance(game, 6.1);
  assert.equal(game.radio.text, 'Second transmission');
  assert.deepEqual(game.journal.map(entry => entry.speaker), ['NOA', 'MIRA']);
});

test('radiation accumulates in marked areas, freezes on pause and persists outside', () => {
  const game = createGame(fixture({ radiation: [{ x: 180, y: 300, w: 120, h: 160, rate: 20 }] }));
  advance(game, 1);
  assert.equal(game.player.contamination, 0);
  walkTo(game, 220);
  advance(game, 1);
  const dose = game.player.contamination;
  assert.ok(dose > 20 && dose < 40);
  game.phase = 'paused';
  advance(game, 3);
  assert.equal(game.player.contamination, dose);
  game.phase = 'playing';
  walkTo(game, 400);
  const outside = game.player.contamination;
  advance(game, 3);
  assert.equal(game.player.contamination, outside);
  assert.equal(game.player.health, 7);
});

test('critical exposure hurts, and revisiting a powered station cleans without replenishing health', () => {
  const game = createGame(fixture({ stations: [{ x: 31, floor: 460, name: 'Dekon' }],
    radiation: [{ x: 180, y: 300, w: 160, h: 160, rate: 40 }] }));
  step(game, { interactPressed: true }, 1 / 120);
  walkTo(game, 240);
  advance(game, 2.5);
  assert.equal(game.player.health, 6);
  assert.ok(game.player.contamination >= 65);
  walkTo(game, 31);
  const health = game.player.health;
  step(game, { interactPressed: true }, 1 / 120);
  assert.equal(game.player.contamination, 0);
  assert.equal(game.player.health, health);
});

test('filter power clears contamination and switches off its connected radiation source', () => {
  const game = createGame(fixture({ stations: [{ x: 420, floor: 460, name: 'Filter' }],
    radiation: [{ x: 180, y: 300, w: 160, h: 160, rate: 30, offWhen: 0 }] }));
  walkTo(game, 420);
  assert.ok(game.player.contamination > 0);
  step(game, { interactPressed: true }, 1 / 120);
  walkTo(game, 240);
  advance(game, 5);
  assert.equal(game.player.contamination, 0);
  assert.equal(game.player.health, 7);
});
