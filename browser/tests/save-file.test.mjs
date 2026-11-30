import test from 'node:test';
import assert from 'node:assert/strict';
import { captureSave, parseSave, applySave, resetSaves, saveRevisionKey, saveFileLimit } from '../src/save-file.mjs';
import { encodeCampaign, decodeCampaign } from '../src/campaign-save.mjs';
import { chapters } from '../src/level.mjs';
import { readProgress } from '../src/progress.mjs';
import { newArena } from '../src/custom-arena.mjs';
import { createGame } from '../src/world.mjs';
import { nightwatch, startWave } from '../src/endless.mjs';
import { prepareShop, buyItem } from '../src/arsenal.mjs';
import { encodeNightwatch, decodeNightwatch } from '../src/nightwatch-save.mjs';

function storage(entries = {}) {
  const values = new Map(Object.entries(entries));
  return { values, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
}

function populated() {
  const game = createGame(nightwatch, { coins: 100 }); prepareShop(game, { x: 0 }); buyItem(game, 'arc');
  const arena = newArena('dock'); arena.name = 'Unser Hafen';
  return storage({ 'flucht-chapters-v3': '[1,2,3,8]', 'flucht-wave-record': '10', 'flucht-skin': 'ember',
    'flucht-campaign-checkpoint': encodeCampaign(createGame(chapters[2], { coins: 17, power: 2 })),
    'flucht-nightwatch-checkpoint': encodeNightwatch(game), 'flucht-arena-draft': JSON.stringify(arena),
    'flucht-arena-library': JSON.stringify({ version: 1, entries: [{ id: 'hafen-1', updatedAt: 100, arena }] }) });
}

test('a complete backup transfers playable purchases, unlocks, arena collection and draft to another browser', () => {
  const source = populated(), save = parseSave(JSON.stringify(captureSave(source))), target = storage();
  applySave(target, save);
  assert.deepEqual(captureSave(target), captureSave(source));
  const progress = readProgress(target);
  const campaign = decodeCampaign(target.getItem('flucht-campaign-checkpoint'));
  assert.equal(campaign.level.chapter, 3); assert.equal(campaign.inventory.power, 2); assert.equal(campaign.inventory.coins, 17);
  assert.equal(progress.selectedSkin, 'ember'); assert.ok(progress.completed.has(8));
  assert.equal(save.arenas.entries[0].arena.name, 'Unser Hafen');
  const resumed = decodeNightwatch(target.getItem('flucht-nightwatch-checkpoint'));
  assert.equal(resumed.inventory.weapons.arc, 1); assert.equal(resumed.inventory.coins, 86);
  startWave(resumed); assert.equal(resumed.endless.wave, 1); assert.equal(resumed.phase, 'playing');
});

test('legacy chapter numbers migrate once and unavailable outfits fall back to Noa', () => {
  for (const [key, expected] of [['flucht-chapters', [1, 2, 6, 8]], ['flucht-chapters-v2', [1, 2, 4, 6]]]) {
    const old = storage({ [key]: '[1,2,3,4]', 'flucht-skin': 'storm', 'flucht-wave-record': '-2' });
    const save = captureSave(old);
    assert.deepEqual(save.progress, { chapters: expected, waveRecord: 0, skin: 'noa' });
    applySave(old, save);
    assert.deepEqual(captureSave(old), save);
  }
  assert.deepEqual([...readProgress(storage({ 'flucht-chapters-v3': '[]', 'flucht-chapters-v2': '[1,2,3,4]' })).completed], []);
});

test('invalid backups are rejected before storage changes and unknown fields never enter the restored state', () => {
  const save = captureSave(populated());
  for (const text of ['null', '{', '[]', ' '.repeat(saveFileLimit + 1)]) assert.throws(() => parseSave(text));
  for (const corrupt of [
    value => { value.version = 99; }, value => { value.progress.chapters.push(9); },
    value => { value.campaign.inventory.coins = -1; },
    value => { value.progress.waveRecord = 1.5; }, value => { value.progress.skin = 'storm'; },
    value => { value.nightwatch.inventory.coins = -1; }, value => { delete value.arenas; },
    value => { value.arenas.entries.push(value.arenas.entries[0]); },
    value => { value.draft.platforms.push({ kind: 'roof', x: 440, y: 520, w: 80 }); },
  ]) {
    const target = populated(), before = [...target.values], input = structuredClone(save); corrupt(input);
    assert.throws(() => applySave(target, parseSave(JSON.stringify(input))));
    assert.deepEqual([...target.values], before);
  }
  const extra = structuredClone(save);
  extra.script = 'alert(1)'; extra.progress.tracker = 'https://example.invalid';
  extra.nightwatch.inventory.script = 'alert(2)'; extra.draft.script = 'alert(3)';
  extra.arenas.entries[0].arena.script = 'alert(4)';
  assert.deepEqual(parseSave(JSON.stringify(extra)), save);
});

test('import replaces only owned game data and undo restores exact prior values including missing keys', () => {
  const target = populated();
  target.removeItem('flucht-skin');
  target.setItem('flucht-sound', 'off'); target.setItem('another-game', 'keep'); target.setItem('flucht-chapters', '[1]');
  const before = new Map(target.values), undo = applySave(target, captureSave(storage()));
  assert.equal(target.getItem('flucht-nightwatch-checkpoint'), null);
  assert.equal(target.getItem('flucht-arena-draft'), null);
  assert.deepEqual(captureSave(target).arenas.entries, []);
  for (const key of ['flucht-sound', 'another-game']) assert.equal(target.getItem(key), before.get(key));
  assert.equal(target.getItem('flucht-chapters'), null);
  const revision = target.getItem(saveRevisionKey);
  undo(); assert.notEqual(target.getItem(saveRevisionKey), revision);
  target.values.delete(saveRevisionKey); assert.deepEqual(target.values, before);
});

test('reset clears both runs, arenas and legacy unlocks, preserves preferences, and can be undone', () => {
  const target = populated(); target.setItem('flucht-chapters-v2', '[1,2,3]');
  target.setItem('flucht-sound', 'off'); target.setItem('unrelated', 'keep');
  const before = new Map(target.values), undo = resetSaves(target), revision = target.getItem(saveRevisionKey);
  assert.equal(captureSave(target).campaign, null); assert.equal(captureSave(target).nightwatch, null);
  assert.deepEqual([...target.values.keys()].sort(), [saveRevisionKey, 'flucht-sound', 'unrelated'].sort());
  assert.deepEqual([...readProgress(target).completed], []);
  assert.equal(readProgress(target).waveRecord, 0);
  undo(); assert.notEqual(target.getItem(saveRevisionKey), revision);
  target.values.delete(saveRevisionKey); assert.deepEqual(target.values, before);
});

test('backups from the first shipped version still import without a campaign checkpoint', () => {
  const old = captureSave(populated()); old.version = 1; delete old.campaign;
  const migrated = parseSave(JSON.stringify(old));
  assert.equal(migrated.version, 2); assert.equal(migrated.campaign, null);
  const target = populated(); applySave(target, migrated);
  assert.equal(target.getItem('flucht-campaign-checkpoint'), null);
  assert.deepEqual(captureSave(target), migrated);
});

test('a quota failure after partial writes rolls back instead of leaving a mixed profile', () => {
  const target = populated(), before = new Map(target.values), originalSet = target.setItem;
  let failed = false;
  target.setItem = (key, value) => {
    if (key === 'flucht-skin' && !failed) { failed = true; throw new Error('QuotaExceededError'); }
    originalSet(key, value);
  };
  assert.throws(() => applySave(target, captureSave(storage())), /bisherige Stand wurde wiederhergestellt/);
  assert.deepEqual(target.values, before);
});

test('a failed reset restores the profile if the revision cannot be written', () => {
  const target = populated(), before = new Map(target.values), originalSet = target.setItem;
  target.setItem = (key, value) => {
    if (key === saveRevisionKey) throw new Error('QuotaExceededError');
    originalSet(key, value);
  };
  assert.throws(() => resetSaves(target), /bisherige Stand wurde wiederhergestellt/);
  assert.deepEqual(target.values, before);
});
