import { arenaForWave } from './nightwatch-arenas.mjs';

const recordings = { shot: 'shot.mp3', jump: 'jump.mp3', hit: 'hit.mp3', empty: 'empty.mp3',
  reload: 'reload.wav', dash: 'dash.wav', destroyed: 'destroyed.wav', land: 'land.wav',
  steam: 'steam.mp3', radio: 'radio-static.mp3', beacon: 'beacon.mp3' };

export async function loadAudio() {
  const recordingsLoaded = Promise.allSettled(Object.entries(recordings).map(async ([name, file]) => {
    const response = await fetch('./assets/audio/' + file);
    if (!response.ok) throw new Error('Sound konnte nicht geladen werden: ' + name);
    return [name, await response.arrayBuffer()];
  }));
  return new GameAudio(recordingsLoaded.then(results => results.filter(result => result.status === 'fulfilled').map(result => result.value)));
}

class GameAudio {
  constructor(encoded) {
    this.missingSamples = 0;
    this.loaded = encoded.then(samples => {
      this.encoded = samples;
      this.missingSamples = Object.keys(recordings).length - samples.length;
    });
    this.enabled = false;
    try { this.enabled = localStorage.getItem('flucht-sound') === 'on'; } catch { /* Sound stays opt-in. */ }
    this.phase = 'menu';
    this.music = new Audio();
    this.music.loop = true;
    this.music.volume = .24;
    this.music.preload = 'none';
  }

  async wake() {
    if (!this.enabled) return;
    if (!this.context) { this.context = new AudioContext(); this.createOutput(); }
    await this.context.resume();
    await this.loaded;
    this.ready ??= Promise.all(this.encoded.map(async ([name, bytes]) =>
      [name, await this.context.decodeAudioData(bytes.slice(0))]));
    this.buffers = Object.fromEntries(await this.ready);
    if (!this.ambience) this.createAmbience();
    this.sync();
  }

  selectChapter(level) {
    this.theme = level.theme;
    this.track = level.music;
    this.music.src = './assets/audio/' + level.music + '.mp3';
    this.sync();
  }

  setPhase(phase) { this.phase = phase; this.sync(); }
  setEnabled(enabled) {
    this.enabled = enabled;
    try { localStorage.setItem('flucht-sound', enabled ? 'on' : 'off'); } catch { /* Keep the session setting. */ }
    this.sync();
    if (enabled) this.wake();
  }

  sync() {
    if (this.enabled && ['playing', 'story', 'complete'].includes(this.phase) && this.context) {
      this.context.resume();
      this.music.play().catch(() => {});
    } else {
      this.music.pause();
      this.context?.suspend();
    }
  }

  createOutput() {
    this.output = this.context.createDynamicsCompressor();
    this.output.threshold.value = -18; this.output.knee.value = 18;
    this.output.ratio.value = 5; this.output.attack.value = .005; this.output.release.value = .16;
    this.output.connect(this.context.destination);
    this.context.createMediaElementSource(this.music).connect(this.output);
  }

  electricShot() {
    const ctx = this.context, now = ctx.currentTime;
    const oscillator = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    oscillator.type = 'sawtooth'; oscillator.frequency.setValueAtTime(1250, now);
    oscillator.frequency.exponentialRampToValueAtTime(180, now + .16);
    filter.type = 'lowpass'; filter.frequency.value = 1800; filter.Q.value = .6;
    gain.gain.setValueAtTime(.07, now); gain.gain.exponentialRampToValueAtTime(.001, now + .18);
    oscillator.connect(filter).connect(gain).connect(this.output);
    oscillator.start(now); oscillator.stop(now + .18);
  }

  createAmbience() {
    const ctx = this.context;
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const channel = noise.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < channel.length; i++) {
      previous = previous * .97 + (Math.random() * 2 - 1) * .03;
      channel[i] = previous * 3;
    }
    const source = ctx.createBufferSource();
    source.buffer = noise; source.loop = true;
    this.ambience = ctx.createGain();
    this.ambience.gain.value = .04;
    source.connect(this.ambience).connect(this.output); source.start();
    this.motor = ctx.createOscillator();
    this.motor.type = 'triangle'; this.motor.frequency.value = 55;
    this.motorGain = ctx.createGain(); this.motorGain.gain.value = 0;
    this.motor.connect(this.motorGain).connect(this.output); this.motor.start();
  }

  update(game, dt) {
    if (game.endless) {
      const music = arenaForWave(game.endless.wave, game.level).music;
      if (music !== this.track) { this.music.volume = 0; this.selectChapter({ theme: game.level.theme, music }); }
    }
    const danger = game.breach || game.enemies.some(e => e.hp > 0 && Math.abs(e.x - game.player.x) < 420)
      || game.stations.some(s => s.started && !s.active);
    const volume = this.phase === 'story' ? .15 : this.phase === 'complete' ? .2 : danger ? .29 : .2;
    this.music.volume += (volume - this.music.volume) * Math.min(1, dt * 2);
    if (this.ambience && this.context.state === 'running') {
      this.ambience.gain.setTargetAtTime(game.breach?.opened ? .085 : this.theme === 'archive' ? .025 : this.theme === 'coast' ? .08 : .04, this.context.currentTime, .5);
      const lift = game.lifts.find(l => Math.abs(l.x - game.player.x) < 190 && game.stations[l.poweredBy].active);
      this.motorGain.gain.setTargetAtTime(lift ? .018 : this.theme === 'archive' ? .006 : 0, this.context.currentTime, .2);
      this.motor.frequency.setTargetAtTime(lift ? 74 : 55, this.context.currentTime, .3);
    }
  }

  play(type, pan = 0) {
    if (!this.enabled || this.context?.state !== 'running' || !this.buffers) return;
    const samples = { 'shot-revolver': ['shot', .44, 1], 'shot-scatter': ['destroyed', .32, 1.5], 'shot-carbine': ['shot', .27, 1.65], 'sapper-arm': ['reload', .23, .55], 'storm-warning': ['radio', .13, 1.4], lightning: ['destroyed', .28, .7], 'shot-arc': ['dash', .28, 1.4], explosion: ['destroyed', .5, .65], jump: ['jump', .35, 1],
      'enemy-shot': ['shot', .18, .7], 'tower-shot': ['shot', .15, .85], 'tower-arc': ['dash', .16, 1.6], 'enemy-hit': ['hit', .2, 1.25], hurt: ['hit', .32, .75],
      'reload-start': ['empty', .23, 1.1], 'reload-tick': ['reload', .45, 1],
      loaded: ['reload', .5, 1.4], dash: ['dash', .4, 1], destroyed: ['destroyed', .4, 1],
      pulse: ['dash', .4, .5], repair: ['reload', .35, .7], shatter: ['hit', .27, 1.8],
      frost: ['dash', .18, 1.8], 'warden-charge': ['steam', .22, 1.3], 'warden-slam': ['destroyed', .4, .45],
      land: ['land', .18, 1], steam: ['steam', .35, 1], breach: ['steam', .5, .55], radio: ['radio', .18, 1], beacon: ['beacon', .5, 1],
      geiger: ['reload', .15, 2.4] };
    const sample = samples[type];
    if (sample) {
      const buffer = this.buffers[sample[0]];
      if (!buffer) return;
      const source = this.context.createBufferSource();
      const gain = this.context.createGain();
      const stereo = this.context.createStereoPanner();
      source.buffer = buffer;
      source.playbackRate.value = sample[2];
      gain.gain.value = sample[1];
      stereo.pan.value = Math.max(-.8, Math.min(.8, pan));
      source.connect(gain).connect(stereo).connect(this.output);
      source.start();
      if (type === 'shot-arc') this.electricShot();
      return;
    }
    const notes = { intercept: [1046, 784], 'bastion-charge': [196, 185, 147], coin: [880, 1320], 'target-mark': [660, 880], cell: [440, 660, 880], heal: [330, 440, 660],
      station: [330, 440, 660, 880], rescue: [392, 494, 587, 784], 'warden-arrival': [110, 147, 110], 'wave-clear': [440, 660, 880], wave: [220, 220], complete: [330, 440, 660, 880, 1320] }[type];
    if (!notes) return;
    notes.forEach((frequency, i) => {
      const now = this.context.currentTime + i * .09;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.055, now);
      gain.gain.exponentialRampToValueAtTime(.001, now + .22);
      oscillator.connect(gain).connect(this.output);
      oscillator.start(now);
      oscillator.stop(now + .22);
    });
  }
}
