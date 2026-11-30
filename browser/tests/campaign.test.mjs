import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step } from '../src/world.mjs';
import { chapters } from '../src/level.mjs';
import { createPilot } from './pilot.mjs';

for (const level of chapters) {
  test('chapter ' + level.chapter + ' is playable through its terrain, missions and encounters', () => {
    const game = createGame(level);
    const pilot = createPilot(level.chapter);
    for (let tick = 0; tick < 18000 && game.phase === 'playing'; tick++) {
      step(game, pilot(game), 1 / 120);
      game.events.length = 0;
    }
    assert.equal(game.phase, 'complete', JSON.stringify({ player: game.player,
      stations: game.stations.map(s => [s.name, s.active, s.progress]),
      enemies: game.enemies.filter(e => e.hp > 0).map(e => [e.x, e.hp]), carried: game.carried }));
    assert.ok(game.stations.every(station => station.active));
    assert.equal(game.carried, 0, 'the energy cell must have been installed');
    if (level.chapter === 2) assert.ok(game.clues.every(clue => clue.found), 'the treehouse route reveals Miras scarf');
    if (level.theme === 'tunnels') assert.ok(game.inventory.rescued, 'the upper detour reaches the shelter');
    if (level.theme === 'archive') {
      assert.ok(game.breach.opened, 'the archive escape takes place after the breach');
      assert.ok(game.player.contamination < 50, 'the upper walkways avoid most of the new dust');
      assert.ok(game.inventory.truth, 'the upper laboratory holds Miras protocol');
    }
  });
}
