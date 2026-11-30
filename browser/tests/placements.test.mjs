import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters } from '../src/level.mjs';
import { createGame, step } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x
  && a.y < b.y + b.h && a.y + a.h > b.y;

function clearSpace(level, body, label) {
  assert.ok(body.x >= 0 && body.x + body.w <= level.width
    && body.y >= 0 && body.y + body.h <= level.height, label + ': outside the level');
  assert.ok(!level.terrain.some(rect => overlaps(body, rect)), label + ': intersects terrain');
}

function standingSpace(level, body, label) {
  clearSpace(level, body, label);
  for (const x of [body.x + 1, body.x + body.w / 2, body.x + body.w - 1]) {
    assert.ok(level.terrain.some(rect => rect.y === body.y + body.h
      && rect.x <= x && rect.x + rect.w > x), label + ': missing ground at x=' + x);
  }
}

test('all campaign enemies, checkpoints and exits stand on clear, supported ground', () => {
  for (const level of chapters) {
    const game = createGame(level);
    const label = 'chapter ' + level.chapter;
    standingSpace(level, game.player, label + ' spawn');
    game.enemies.forEach((enemy, i) => (enemy.kind === 'scout' ? clearSpace : standingSpace)(level, enemy, label + ' enemy ' + i));
    for (const device of game.devices) {
      standingSpace(level, { x: device.x - 23, y: device.floor - 60, w: 46, h: 60 }, label + ' ' + device.kind);
    }
    for (const station of level.stations) {
      standingSpace(level, { x: station.x - 24, y: station.floor - 72, w: 48, h: 72 }, label + ' ' + station.name);
    }
    for (const clue of game.clues) {
      standingSpace(level, { x: clue.x - 14, y: clue.floor - 58, w: 30, h: 58 }, label + ' ' + clue.name);
    }
    standingSpace(level, { x: level.exit.x - 48, y: level.exit.floor - 96, w: 96, h: 96 }, label + ' exit');
  }
});

test('every declared patrol stays on a continuous floor without entering walls or terminals', () => {
  for (const level of chapters) {
    for (const enemy of createGame(level).enemies.filter(e => e.kind === 'soldier')) {
      const label = 'chapter ' + level.chapter + ' patrol at ' + enemy.x;
      assert.ok(enemy.x >= enemy.patrol[0] && enemy.x <= enemy.patrol[1], label + ': spawn outside patrol');
      for (let x = enemy.patrol[0]; x <= enemy.patrol[1]; x++) {
        const body = { ...enemy, x };
        standingSpace(level, body, label);
        assert.ok(!level.stations.some(s => overlaps(body,
          { x: s.x - 24, y: s.floor - 72, w: 48, h: 72 })), label + ': walks through terminal');
      }
    }
  }
});

test('collectibles are clear of terrain and do not obscure one another', () => {
  for (const level of chapters) {
    const pickups = ['coins', 'cells', 'medkits'].flatMap(kind => (level[kind] || []).map(([x, y], i) => ({
      label: 'chapter ' + level.chapter + ' ' + kind + ' ' + i,
      x: x - 12, y: y - (kind === 'cells' ? 18 : 12), w: 24, h: kind === 'cells' ? 36 : 24,
    })));
    for (const [i, pickup] of pickups.entries()) {
      clearSpace(level, pickup, pickup.label);
      assert.ok(!pickups.slice(i + 1).some(other => overlaps(pickup, other)), pickup.label + ': overlaps another pickup');
    }
  }
});

test('uplink reinforcements spawn and fly in open space throughout their orbit', () => {
  for (const level of chapters) {
    for (const station of level.stations.filter(s => s.kind === 'defend')) {
      const encounter = createGame({ ...level, enemies: [],
        spawn: { x: station.x - 11, y: station.floor - 56 } });
      step(encounter, { interactPressed: true }, 1 / 120);
      const drones = encounter.enemies.filter(e => e.kind === 'drone');
      assert.equal(drones.length, 2, station.name + ': missing reinforcements');
      const flight = createGame({ ...level, enemies: drones });
      for (let tick = 0; tick < 480; tick++) {
        step(flight, {}, 1 / 60);
        flight.enemies.forEach((drone, i) => clearSpace(level, drone, station.name + ' drone ' + i));
      }
    }
  }
});

test('scout patrols stay clear of terrain throughout their flight', () => {
  for (const level of chapters) {
    const game = createGame({ ...level, enemies: level.enemies.filter(enemy => enemy.kind === 'scout') });
    for (let tick = 0; tick < 1200; tick++) {
      step(game, {}, 1 / 120);
      game.enemies.forEach(enemy => clearSpace(level, enemy, 'chapter ' + level.chapter + ' scout'));
    }
  }
});

test('nightwatch spawn points support ground units and siege bosses, while flights stay clear', () => {
  for (const wave of [1, 5, 6, 10, 11, 15, 25, 35, 45]) {
    const game = createGame(nightwatch); game.endless.wave = wave - 1; startWave(game);
    game.player.invincible = 1000;
    const checked = new Set();
    for (let tick = 0; tick < 12000 && game.phase === 'playing'; tick++) {
      step(game, {}, 1 / 120);
      for (const enemy of game.enemies) {
        const flying = ['drone', 'scout', 'mender', 'jammer', 'hunter'].includes(enemy.kind);
        if (checked.has(enemy)) continue;
        (flying ? clearSpace : standingSpace)({ ...nightwatch, terrain: game.terrain }, enemy, 'wave ' + wave + ' ' + enemy.kind);
        checked.add(enemy);
        // Spawn geometry only; the combat run is covered separately.
        enemy.hp = 0;
      }
    }
    assert.equal(checked.size, game.endless.total);
    if (wave % 5 === 0) assert.ok([...checked].some(enemy => enemy.boss));
  }
});
