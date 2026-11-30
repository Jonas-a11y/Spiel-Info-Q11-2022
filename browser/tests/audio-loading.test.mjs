import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAudio } from '../src/audio.mjs';
import { createGame } from '../src/world.mjs';
import { nightwatch } from '../src/endless.mjs';

test('a failed optional sound request leaves the game loadable and keeps sound opt-in', async () => {
  const original = { fetch: globalThis.fetch, Audio: globalThis.Audio, localStorage: globalThis.localStorage };
  globalThis.fetch = async url => {
    if (url.endsWith('/shot.mp3')) throw new TypeError('Failed to fetch');
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  };
  globalThis.Audio = class { play() { throw new Error('Loading must not start playback'); } };
  globalThis.localStorage = { getItem: () => null };
  try {
    const audio = await loadAudio();
    await audio.loaded;
    assert.equal(audio.missingSamples, 1);
    assert.equal(audio.enabled, false);
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});

test('a stalled optional sound does not delay game initialization', async () => {
  const original = { fetch: globalThis.fetch, Audio: globalThis.Audio, localStorage: globalThis.localStorage };
  let release, available = false;
  const stalled = new Promise(resolve => { release = resolve; });
  globalThis.fetch = async () => { await stalled; return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) }; };
  globalThis.Audio = class { pause() {} play() { throw new Error('Loading must not start playback'); } };
  globalThis.localStorage = { getItem: () => null };
  const loading = loadAudio().then(audio => { available = true; return audio; });
  try {
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(available, true);
    const audio = await loading;
    audio.setPhase('playing');
    assert.equal(audio.enabled, false);
    release();
    await audio.loaded;
    assert.equal(audio.missingSamples, 0);
  } finally {
    release();
    await loading;
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});

test('nightwatch music follows arena changes without restarting within a position or enabling playback', async () => {
  const original = { fetch: globalThis.fetch, Audio: globalThis.Audio, localStorage: globalThis.localStorage };
  const tracks = [];
  globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) });
  globalThis.Audio = class {
    set src(value) { tracks.push(value); }
    pause() {}
    play() { throw new Error('Arena changes must respect mute'); }
  };
  globalThis.localStorage = { getItem: () => 'off' };
  try {
    const audio = await loadAudio(), game = createGame(nightwatch);
    audio.selectChapter(nightwatch);
    for (const wave of [1, 5, 6, 10, 11, 15, 16]) {
      game.endless.wave = wave;
      for (let frame = 0; frame < 3; frame++) audio.update(game, 1 / 60);
    }
    assert.deepEqual(tracks, ['night-quay', 'night-dock', 'night-breakwater', 'night-quay'].map(name => './assets/audio/' + name + '.mp3'));
    assert.equal(audio.enabled, false);
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
