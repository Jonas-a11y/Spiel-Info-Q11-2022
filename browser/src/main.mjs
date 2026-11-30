import { loadAssets } from './assets.mjs';
import { chapters } from './level.mjs';
import { loadAudio } from './audio.mjs';
import { createGame, step, respawn, nearbyStation, exitReady } from './world.mjs';
import { render, followCamera, pointerToWorld, drawMagazine, VIEW_WIDTH, VIEW_HEIGHT } from './render.mjs';
import { renderScene } from './scenes.mjs';
import { navigationObjective, fieldHint } from './guidance.mjs';
import { renderMission } from './mission-ui.mjs';
import { nearbyDevice, deviceHint } from './interactions.mjs';
import { weapons, maxHealth, weaponStats, equipWeapon, prepareShop } from './arsenal.mjs';
import { renderWorkshop } from './workshop-ui.mjs';
import { arenaForWave } from './nightwatch-arenas.mjs';
import { encounterNotes } from './bestiary.mjs';
import { nightwatchSaveKey, decodeNightwatch, encodeNightwatch } from './nightwatch-save.mjs';
import { campaignSaveKey, decodeCampaign, encodeCampaign, checkpointName } from './campaign-save.mjs';
import { saveRevisionKey } from './save-file.mjs';
import { nightwatch, startWave } from './endless.mjs';
import { skins, skinUnlocked } from './cosmetics.mjs';
import { chapterEnding, nightwatchArrival } from './story.mjs';
import { updateNightwatchHud } from './nightwatch-ui.mjs';
import { operationInRange, operationInstruction } from './nightwatch-ops.mjs';
import { nearbyDamagedWall } from './defenses.mjs';
import { parseArena, customArenaLevel, arenaPlayKey } from './custom-arena.mjs';
import { readProgress, progressKey } from './progress.mjs';

const $ = id => document.getElementById(id);
const canvas = $('game');
const stage = $('stage');
const keys = new Set();
const pending = { jumpPressed: false, interactPressed: false, reloadPressed: false, dashPressed: false, dropPressed: false, pulsePressed: false, markPressed: false };
const pointer = { x: 0, y: 0, inside: false, held: false };
const camera = { x: 0, y: 108 };
const effects = [];
let chapterIndex = 0;
let game = createGame(chapters[chapterIndex]);
game.phase = 'menu';
let assets;
let lastPhase;
let audio;
let shot = null;
let hitstop = 0;
let flash = 0;
let sceneTime = 0;
let dialogueTime = 0;
let storyIndex = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let completed = new Set();
let waveRecord = 0, selectedSkin = 'noa';
let selectedChapter = 0, saveRevision = null, invalidated = false, confirmedStart = null;
try {
  ({ completed, waveRecord, selectedSkin } = readProgress(localStorage));
  saveRevision = localStorage.getItem(saveRevisionKey);
} catch { /* Chapter selection still works when browser storage is unavailable. */ }

function saveGame() {
  if (invalidated || game.phase === 'menu' || game.level.customArena) return;
  if (game.endless && game.phase !== 'workshop') return;
  let message;
  try {
    if (localStorage.getItem(saveRevisionKey) !== saveRevision) { invalidateSave(); return; }
    localStorage.setItem(game.endless ? nightwatchSaveKey : campaignSaveKey, game.endless ? encodeNightwatch(game) : encodeCampaign(game));
    message = game.endless ? 'Gesichert · Nächster Einstieg in dieser Wellenpause, einschließlich deiner Käufe.'
      : 'Gesichert · Kapitel ' + game.level.chapter + ' · ' + checkpointName(game) + '. Ausrüstung und Missionsfortschritt bleiben erhalten.';
  } catch { message = 'Speichern nicht möglich. Dein Browser verweigert den Zugriff oder der Speicher ist voll. Lass diesen Tab geöffnet.'; }
  $('save-status-line').textContent = $('checkpoint-status').textContent = message;
}

function invalidateSave() {
  invalidated = true;
  clearInput();
  audio?.setPhase('menu');
  try { sessionStorage.removeItem(arenaPlayKey); } catch {}
  if (game.level.customArena) history.replaceState(null, '', location.pathname);
  location.reload();
}
window.addEventListener('storage', event => {
  if (event.key === saveRevisionKey && event.newValue && event.newValue !== saveRevision) invalidateSave();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) { invalidated = true; location.reload(); }
});
window.addEventListener('pagehide', saveGame);

function requestNewRun(kind, start) {
  let exists = false;
  try { exists = !!localStorage.getItem(kind === 'campaign' ? campaignSaveKey : nightwatchSaveKey); } catch {}
  if (!exists) { start(); return; }
  confirmedStart = start;
  $('replace-text').textContent = kind === 'campaign'
    ? 'Der aktuelle Kampagnenstand wird durch einen neuen Kapitelstart ersetzt. Kapitelabschlüsse, Outfits und Nachtwache bleiben erhalten. Deine bisherige Ausrüstung kannst du mit einer Sicherungsdatei bewahren.'
    : 'Die gespeicherte Wellenpause wird durch eine neue Nachtwache ersetzt. Kampagne, Rekord und Outfits bleiben erhalten.';
  $('replace-run').showModal();
}
$('replace-confirm').onclick = () => { $('replace-run').close(); confirmedStart(); confirmedStart = null; };
$('replace-cancel').onclick = () => { $('replace-run').close(); confirmedStart = null; };

function nextChapter() {
  const index = chapters.findIndex(level => !completed.has(level.chapter));
  return index < 0 ? 0 : index;
}

function updateChapterMenu() {
  let savedRun = null, savedCampaign = null;
  try {
    savedRun = decodeNightwatch(localStorage.getItem(nightwatchSaveKey));
    savedCampaign = decodeCampaign(localStorage.getItem(campaignSaveKey));
  } catch {}
  $('resume-nightwatch').hidden = !savedRun;
  $('resume-nightwatch').textContent = savedRun ? 'NACHTWACHE FORTSETZEN · WELLE ' + (savedRun.endless.wave + 1) + ' ↗' : '';
  $('endless-button').disabled = !completed.has(8);
  $('endless-button').textContent = completed.has(8) ? (savedRun ? 'NEUE NACHTWACHE · REKORD ' : 'NACHTWACHE ↗ · REKORD ') + waveRecord : 'NACHTWACHE · NACH DEM FINALE';
  updateSkins();
  $('campaign-progress').textContent = String(completed.size).padStart(2, '0') + ' / 0' + chapters.length;
  $('play-button').textContent = savedCampaign ? 'KAMPAGNE FORTSETZEN ↗' : completed.size === chapters.length ? 'GESCHICHTE NEU ERLEBEN ↗'
    : completed.size ? 'WEITER IN KAPITEL 0' + (nextChapter() + 1) + ' ↗' : 'GESCHICHTE BEGINNEN ↗';
  $('campaign-save').textContent = savedCampaign ? 'Kapitel 0' + savedCampaign.level.chapter + ' · ' + savedCampaign.level.title + '\n' + checkpointName(savedCampaign)
    : 'Dein Weg wird automatisch in diesem Browser gesichert.';
  selectChapter(savedCampaign ? savedCampaign.level.chapter - 1 : nextChapter());
  for (const button of $('chapter-list').children) {
    const level = chapters[Number(button.dataset.chapter)], done = completed.has(level.chapter);
    button.classList.toggle('completed', done);
    button.setAttribute('aria-label', 'Kapitel ' + level.chapter + ': ' + level.title + (done ? ' · abgeschlossen' : ''));
  }
}

for (const [index, level] of chapters.entries()) {
  const button = document.createElement('button');
  button.type = 'button'; button.disabled = true; button.dataset.chapter = index;
  const number = document.createElement('span'); number.textContent = '0' + level.chapter;
  const title = document.createElement('span'); title.textContent = level.title;
  button.append(number, title); button.addEventListener('click', () => selectChapter(index));
  $('chapter-list').append(button);
}

function selectChapter(index) {
  selectedChapter = index;
  const level = chapters[index];
  for (const button of $('chapter-list').children) button.setAttribute('aria-pressed', String(Number(button.dataset.chapter) === index));
  $('chapter-preview-title').textContent = '0' + level.chapter + ' / ' + level.title;
  $('chapter-preview-text').textContent = level.story.subtitle;
  $('chapter-start').textContent = 'KAPITEL 0' + level.chapter + ' NEU STARTEN ↗';
}

function updateSkins() {
  game.skin = selectedSkin;
  $('skin-select').replaceChildren(...skins.map(skin => {
    const option = document.createElement('option'); option.value = skin.id;
    option.disabled = !skinUnlocked(skin, completed, waveRecord);
    option.textContent = skin.name + (option.disabled ? ' · ' + skin.requirement : ' ✓'); return option;
  }));
  $('skin-select').value = selectedSkin;
  document.querySelector('.hero-figure').src = './assets/player-portrait' + (selectedSkin === 'noa' ? '' : '-' + selectedSkin) + '.png';
  $('skin-progress').textContent = skins.filter(skin => skinUnlocked(skin, completed, waveRecord)).length + ' / ' + skins.length + ' Outfits freigeschaltet';
  const ctx = $('skin-preview').getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, 48, 72);
  const sprite = assets['player-run' + (selectedSkin === 'noa' ? '' : '-' + selectedSkin)];
  ctx.drawImage(sprite, 48, 0, 16, 24, 0, 0, 48, 72);
}
$('skin-select').addEventListener('change', event => {
  selectedSkin = event.target.value; game.skin = selectedSkin;
  try { localStorage.setItem('flucht-skin', selectedSkin); } catch {}
  updateSkins();
});

function clearInput() {
  keys.clear();
  pointer.held = false;
  for (const key of Object.keys(pending)) pending[key] = false;
  for (const button of $('touch-controls').children) button.classList.remove('pressed');
}

function consumeEvents() {
  for (const event of game.events.splice(0)) {
    if (event.type === 'station') saveGame();
    audio.play(event.type === 'complete' && game.level.finale ? 'beacon' : event.type === 'shot' ? 'shot-' + event.weapon : event.type,
      event.x === undefined ? 0 : (event.x - game.player.x) / 600);
    if (event.type === 'hurt') flash = 0.2;
    if (event.type === 'hurt') hitstop = .025;
    const count = event.type === 'explosion' ? 28 : event.type === 'destroyed' ? 22 : event.type === 'station' ? 18
      : event.type === 'shatter' || event.type === 'frost' || event.type === 'warden-slam' ? 18 : event.type === 'repair' || event.type === 'rescue' ? 14 : event.type === 'impact' ? 6 : event.type === 'coin' ? 5
      : event.type === 'dash' || event.type === 'land' ? 10 : 0;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 25 + Math.random() * 100;
      effects.push({ x: event.x, y: event.y, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40, age: 0, life: 0.3 + Math.random() * 0.45,
        size: event.type === 'destroyed' ? 4 : 2,
        color: event.type === 'shatter' || event.type === 'frost' ? '#aeeff1' : ['station', 'rescue', 'repair'].includes(event.type) ? '#bbdfa4' : '#edbb6b' });
    }
    if (event.type === 'arc') effects.push({ ...event, age: 0, life: .18 });
    if (event.type === 'shot') {
      shot = { time: game.time, ammo: event.ammo, weapon: event.weapon };
      effects.push({ x: event.x + event.dx * 19, y: event.y + event.dy * 19,
        vx: 0, vy: 0, age: 0, life: 0.05, size: 5, color: '#fff0b1' });
    }
  }
}

function startCampaign(index = chapterIndex, inventory) {
  chapterIndex = index;
  startGame(chapters[index], inventory);
}

function startGame(level, inventory, checkpoint = null) {
  game = checkpoint || createGame(level, level.customArena ? { coins: level.customArena.mission.startCoins } : inventory);
  if (game.endless && !level.customArena && !checkpoint) {
    const memory = ['MIRA', nightwatchArrival(game.inventory)];
    game.level = { ...level, story: { ...nightwatch.story, intro: [nightwatch.story.intro[0], memory, ...nightwatch.story.intro.slice(1)] } };
    game.journal.push({ speaker: memory[0], text: memory[1] });
  }
  if (level.mode === 'endless' && !level.customArena && !checkpoint) { try { localStorage.removeItem(nightwatchSaveKey); } catch {} }
  game.skin = selectedSkin;
  if (!checkpoint) game.phase = 'story';
  sceneTime = 0; dialogueTime = 0; storyIndex = 0;
  camera.x = checkpoint ? Math.max(0, Math.min(level.width - VIEW_WIDTH, game.player.x - VIEW_WIDTH * .38)) : 0;
  camera.y = checkpoint ? Math.max(0, Math.min(level.height - VIEW_HEIGHT, game.player.y - 150)) : game.level.height - VIEW_HEIGHT;
  shot = null;
  hitstop = 0;
  effects.length = 0;
  clearInput();
  audio.selectChapter(game.level);
  audio.wake();
  lastPhase = null;
  updatePhase();
  if (!checkpoint) {
    updateStoryLine();
    $('story-next').focus({ preventScroll: true });
  }
}

function startNightwatch() {
  let memory = game.endless ? game.inventory : null;
  if (!memory) {
    try {
      const campaign = decodeCampaign(localStorage.getItem(campaignSaveKey));
      if (campaign?.level.finale && campaign.phase === 'complete') memory = campaign.inventory;
    } catch { /* A fresh Nightwatch remains available without browser storage. */ }
  }
  startGame(nightwatch, { coins: 12, rescued: memory?.rescued || false, truth: memory?.truth || false });
}

function speakerPortrait(speaker) {
  if (speaker === 'NOA') return 'player-portrait' + (selectedSkin === 'noa' ? '' : '-' + selectedSkin);
  if (speaker.startsWith('MIRA')) return 'mira-portrait';
  return speaker === 'ILA' ? 'ila-portrait' : 'echo-portrait';
}

function updateStoryLine() {
  const [speaker, text] = game.level.story.intro[storyIndex];
  $('story-speaker').textContent = speaker;
  $('story-fulltext').textContent = text;
  $('story-portrait').src = './assets/' + speakerPortrait(speaker) + '.png';
  $('story-count').textContent = '0' + (storyIndex + 1) + ' / 0' + game.level.story.intro.length;
  dialogueTime = 0;
  audio.play('radio');
}

function finishStory() {
  if (game.endless && game.endless.wave === 0) prepareShop(game, { x: 0 });
  else game.phase = 'playing';
  clearInput(); updatePhase(); canvas.focus({ preventScroll: true });
}

function advanceStory() {
  const text = game.level.story.intro[storyIndex][1];
  if (!reducedMotion.matches && dialogueTime * 38 < text.length) { dialogueTime = text.length / 38; return; }
  if (++storyIndex === game.level.story.intro.length) finishStory();
  else updateStoryLine();
}

function formatTime(seconds) {
  return Math.floor(seconds / 60).toString().padStart(2, '0') + ':'
    + Math.floor(seconds % 60).toString().padStart(2, '0');
}

function updatePhase() {
  if (lastPhase === game.phase) return;
  lastPhase = game.phase;
  $('overlay').scrollTop = 0;
  $('workshop').scrollTop = 0;
  $('pause-content').scrollTop = 0;
  stage.dataset.phase = game.phase;
  stage.dataset.mode = game.endless ? 'endless' : 'campaign';
  $('mission-context').hidden = !game.endless;
  stage.classList.toggle('custom-arena', !!game.level.customArena);
  const inGame = game.phase === 'playing';
  $('overlay').hidden = inGame || game.phase === 'story';
  $('story-panel').hidden = game.phase !== 'story';
  $('menu-content').hidden = game.phase !== 'menu';
  $('state-content').hidden = game.phase === 'menu';
  $('hud').hidden = ['menu', 'complete', 'story', 'workshop', 'paused'].includes(game.phase);
  audio?.setPhase(game.phase);
  $('pause-button').disabled = game.phase !== 'playing' && game.phase !== 'paused';
  $('pause-button').setAttribute('aria-label', game.phase === 'paused' ? 'Spiel fortsetzen' : 'Spiel pausieren');
  $('map-button').hidden = !!game.endless || !['playing', 'paused'].includes(game.phase);
  $('map-button').setAttribute('aria-pressed', String(game.phase === 'paused'));
  $('map-button').setAttribute('aria-label', game.phase === 'paused' ? 'Karte schließen und weiterspielen' : 'Karte und Auftrag öffnen');
  $('pause-content').hidden = !['paused', 'dead'].includes(game.phase);
  renderMission(game);
  $('results').hidden = game.phase !== 'complete';
  $('appearance').hidden = game.phase !== 'menu';
  $('editor-return').hidden = !game.level.customArena;
  if (!game.level.customArena && game.endless?.cleared > waveRecord) {
    waveRecord = game.endless.cleared;
    try { localStorage.setItem('flucht-wave-record', String(waveRecord)); } catch {}
  }
  if (game.phase === 'dead' && game.endless && !game.level.customArena) { try { localStorage.removeItem(nightwatchSaveKey); } catch {} }
  $('workshop').hidden = game.phase !== 'workshop';
  $('save-controls').hidden = game.level.customArena || !['paused', 'dead', 'complete'].includes(game.phase);
  $('save-now').hidden = !!game.endless;
  if (game.endless) $('save-status-line').textContent = 'Die Nachtwache wird in jeder Wellenpause gesichert. Bei einer Niederlage endet dieser Lauf.';
  $('signals').replaceChildren(...game.stations.map((station, index) => {
    const span = document.createElement('span'); span.textContent = '0' + (index + 1); return span;
  }));
  if (game.phase === 'workshop') {
    if (game.waypoint === 'device-' + game.devices.indexOf(game.shop)) game.waypoint = null;
    renderWorkshop(game, saveGame);
  }
  const guide = ['paused', 'dead'].includes(game.phase) ? encounterNotes(game) : [];
  $('field-guide').hidden = guide.length === 0;
  if (guide.length) $('field-guide-entries').replaceChildren(...guide.map(({ name, advice }) => {
    const entry = document.createElement('div'), title = document.createElement('dt'), text = document.createElement('dd');
    title.textContent = name; text.textContent = advice; entry.append(title, text); return entry;
  }));
  $('journal').hidden = game.phase !== 'paused' || game.journal.length === 0;
  if (game.phase === 'paused') {
    $('journal-entries').replaceChildren(...game.journal.slice().reverse().map(entry => {
      const p = document.createElement('p');
      const speaker = document.createElement('b'); speaker.textContent = entry.speaker + ' · ';
      p.append(speaker, document.createTextNode(entry.text)); return p;
    }));
  }
  if (game.phase === 'menu') updateChapterMenu();
  if (game.phase === 'story') {
    $('story-place').textContent = game.level.story.place;
    $('story-title').textContent = (game.level.customArena ? 'ARENA' : game.endless ? 'ENDLOS' : '0' + game.level.chapter) + ' / ' + game.level.title;
    $('story-subtitle').textContent = game.level.story.subtitle;
  }
  $('edition').textContent = game.level.customArena ? 'STELLUNGSBAU / PROBESPIEL' : game.endless ? 'NACHTWACHE / ENDLOS' : 'KAMPAGNE / KAPITEL 0' + game.level.chapter;
  canvas.setAttribute('aria-label', 'Flucht, ' + (game.endless ? 'Nachtwache' : 'Kapitel ' + game.level.chapter) + '. Steuerung mit Tastatur und Maus.');
  const panels = {
    paused: ['FUNKPAUSE', 'Ein Moment Stille.', 'Das Signal wartet. Setze deinen Weg fort, wenn du bereit bist.', 'WEITERSPIELEN ↗'],
    workshop: ['VERSORGUNGSWERKSTATT', game.endless ? 'Wir lassen das Licht an.' : 'Bereit für den Weg.', game.endless ? 'Ausrüstung wählen. Stellung ausbauen. Die nächste Stimme nach Hause bringen.' : 'Waffen entwickeln, Module stapeln. Dein Build reist mit dir durch die Kampagne.', game.endless ? 'WELLE ' + (game.endless.wave + 1) + ' STARTEN ↗' : 'WERKSTATT VERLASSEN ↗'],
    dead: game.endless ? ['NACHTWACHE BEENDET', 'Das Signal bleibt.', game.endless.cleared + ' Wellen überstanden · ' + game.endless.rescued + (game.endless.rescued === 1 ? ' Boot' : ' Boote') + ' zur Insel geleitet. Dein Rekord: ' + waveRecord + '. Letzter Treffer: ' + game.endless.deathCause + '. Ein neuer Lauf beginnt mit 12 Münzen und dem Revolver.', 'NEUE NACHTWACHE ↗'] : ['VERBINDUNG UNTERBROCHEN', 'Noch nicht vorbei.', 'Echo hat deinen letzten Kontrollpunkt gespeichert. Ausrüstung und Missionsfortschritt bleiben erhalten.', 'AM KONTROLLPUNKT STARTEN ↗'],
    complete: [game.level.chapter === chapters.length ? 'DIE LETZTE NACHT / ENDE' : 'KAPITEL 0' + game.level.chapter + ' ABGESCHLOSSEN',
      game.level.story.endTitle, chapterEnding(game),
      chapterIndex < chapters.length - 1 ? 'WEITER ZU KAPITEL 0' + (chapterIndex + 2) + ' ↗' : 'MIT AUSRÜSTUNG ZUR NACHTWACHE ↗'],
  };
  if (panels[game.phase]) {
    if (game.level.customArena && game.phase === 'complete') panels.complete = ['EIGENER EINSATZ ABGESCHLOSSEN', game.level.story.endTitle, game.level.story.endText, 'EINSATZ ERNEUT SPIELEN ↗'];
    if (game.level.customArena && game.phase === 'dead') panels.dead = ['PROBESPIEL BEENDET', game.level.title, game.endless.cleared + ' Wellen überstanden. Letzter Treffer: ' + game.endless.deathCause + '. Über „Editor“ kannst du deine Stellung weiterbauen.', 'ENTWURF ERNEUT TESTEN ↗'];
    const [tag, title, text, button] = panels[game.phase];
    $('state-tag').textContent = tag;
    $('state-title').textContent = title;
    $('state-text').textContent = text;
    $('primary-button').textContent = button;
    if (game.phase === 'complete') {
      sceneTime = 0;
      if (!game.level.customArena) {
        completed.add(game.level.chapter);
        try { localStorage.setItem(progressKey, JSON.stringify([...completed])); } catch { /* Keep this session playable. */ }
      }
      $('results').innerHTML = '<div><dt>ZEIT</dt><dd>' + formatTime(game.time)
        + '</dd></div><div><dt>GEFUNDEN</dt><dd>' + game.collected
        + '</dd></div><div><dt>NEUSTARTS</dt><dd>' + game.deaths + '</dd></div>';
      if (game.level.customArena) $('results').innerHTML = '<div><dt>ZEIT</dt><dd>' + formatTime(game.time) + '</dd></div><div><dt>WELLEN</dt><dd>' + game.endless.cleared + '</dd></div><div><dt>BOOTE</dt><dd>' + game.endless.rescued + '</dd></div>';
    }
    clearInput();
    $('primary-button').focus({ preventScroll: true });
  }
  saveGame();
}

function pause() {
  if (game.phase === 'workshop') {
    if (game.endless) startWave(game); else game.phase = 'playing';
    clearInput(); updatePhase(); canvas.focus({ preventScroll: true }); return;
  }
  if (game.phase === 'playing') {
    game.phase = 'paused';
    clearInput();
  } else if (game.phase === 'paused') {
    game.phase = 'playing';
    canvas.focus({ preventScroll: true });
  }
  updatePhase();
}

function pressKey(code, repeat = false) {
  if (!assets) return;
  if (game.phase === 'story') {
    if (!repeat && (code === 'Space' || code === 'Enter')) advanceStory();
    if (!repeat && code === 'Escape') finishStory();
    return;
  }
  if (code === 'Escape' && !repeat) {
    if (game.phase !== 'workshop' || !game.endless) pause();
    return;
  }
  if (code === 'KeyM' && !repeat && !game.endless && ['playing', 'paused'].includes(game.phase)) { pause(); return; }
  if (['paused', 'dead', 'complete'].includes(game.phase) && code === 'Enter' && !repeat) {
    $('primary-button').click(); return;
  }
  if (game.phase !== 'playing') return;
  const selectedWeapon = weapons.find(weapon => code === 'Digit' + weapon.key);
  if (selectedWeapon && !repeat) equipWeapon(game, selectedWeapon.id);
  if (code === 'KeyX' && !repeat) {
    const owned = weapons.filter(weapon => game.inventory.weapons[weapon.id]);
    equipWeapon(game, owned[(owned.findIndex(weapon => weapon.id === game.inventory.weapon) + 1) % owned.length].id);
  }
  keys.add(code);
  if (repeat) return;
  if (code === 'Space' || code === 'ArrowUp') pending.jumpPressed = true;
  if (code === 'KeyE') pending.interactPressed = true;
  if (code === 'KeyR') pending.reloadPressed = true;
  if (code === 'KeyQ') pending.dashPressed = true;
  if (code === 'KeyC') pending.pulsePressed = true;
  if (code === 'KeyV') pending.markPressed = true;
  if (code === 'KeyS' || code === 'ArrowDown') pending.dropPressed = true;
}

window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || $('replace-run').open) return;
  if (event.target instanceof HTMLSelectElement) return;
  if (event.target instanceof HTMLElement && event.target.closest('button, summary, a') && ['Space', 'Enter'].includes(event.code)) return;
  if (event.code === 'Escape'
    || game.phase === 'playing' && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)
    || game.phase === 'story' && event.code === 'Space') event.preventDefault();
  pressKey(event.code, event.repeat);
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => { clearInput(); if (game.phase === 'playing') pause(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (game.phase === 'playing') pause();
  saveGame();
});

canvas.addEventListener('pointermove', event => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  const rect = canvas.getBoundingClientRect();
  pointer.inside = pointer.x >= rect.left && pointer.x <= rect.right
    && pointer.y >= rect.top && pointer.y <= rect.bottom;
});
canvas.addEventListener('pointerdown', event => {
  if (game.phase !== 'playing' || event.button !== 0) return;
  event.preventDefault();
  canvas.focus({ preventScroll: true });
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.inside = true;
  pointer.held = true;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointerup', () => { pointer.held = false; });
canvas.addEventListener('pointercancel', () => { pointer.held = false; });
canvas.addEventListener('lostpointercapture', () => { pointer.held = false; });
canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
canvas.addEventListener('contextmenu', event => {
  event.preventDefault();
  if (game.phase === 'playing' && game.endless) {
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.inside = true;
    pending.markPressed = true; canvas.focus({ preventScroll: true });
  }
});

for (const button of $('touch-controls').children) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    button.classList.add('pressed');
    pressKey(button.dataset.key);
  });
  const release = () => { keys.delete(button.dataset.key); button.classList.remove('pressed'); };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
}

$('map-button').addEventListener('click', pause);
$('resume-nightwatch').addEventListener('click', () => {
  let checkpoint = null;
  try { checkpoint = decodeNightwatch(localStorage.getItem(nightwatchSaveKey)); } catch {}
  if (checkpoint) startGame(nightwatch, undefined, checkpoint);
  else updateChapterMenu();
});
$('endless-button').addEventListener('click', () => requestNewRun('nightwatch', startNightwatch));
$('play-button').addEventListener('click', () => {
  let checkpoint = null;
  try { checkpoint = decodeCampaign(localStorage.getItem(campaignSaveKey)); } catch {}
  if (checkpoint) { chapterIndex = checkpoint.level.chapter - 1; startGame(checkpoint.level, undefined, checkpoint); }
  else requestNewRun('campaign', () => startCampaign(nextChapter()));
});
$('chapter-start').addEventListener('click', () => requestNewRun('campaign', () => startCampaign(selectedChapter)));
$('save-now').addEventListener('click', saveGame);
$('story-next').addEventListener('click', advanceStory);
$('story-skip').addEventListener('click', finishStory);
$('pause-button').addEventListener('click', pause);
$('pulse-button').addEventListener('click', () => { pending.pulsePressed = true; canvas.focus({ preventScroll: true }); });
$('primary-button').addEventListener('click', () => {
  if (game.phase === 'paused' || game.phase === 'workshop') pause();
  else if (game.phase === 'dead') {
    if (game.endless) { if (game.level.customArena) startGame(game.level); else startNightwatch(); return; }
    respawn(game);
    camera.x = Math.max(0, Math.min(game.level.width - VIEW_WIDTH, game.player.x - VIEW_WIDTH * 0.38));
    camera.y = Math.max(0, Math.min(game.level.height - VIEW_HEIGHT, game.player.y - 150));
    effects.length = 0;
    updatePhase();
    canvas.focus({ preventScroll: true });
  } else if (game.phase === 'complete') {
    if (game.level.customArena) { startGame(game.level); return; }
    if (game.level.finale) requestNewRun('nightwatch', () => startGame(nightwatch, game.inventory));
    else startCampaign(chapterIndex + 1, game.inventory);
  }
});

$('secondary-button').addEventListener('click', () => {
  saveGame();
  if (game.level.customArena) history.replaceState(null, '', location.pathname);
  chapterIndex = 0;
  game = createGame(chapters[0]);
  game.skin = selectedSkin;
  shot = null;
  game.phase = 'menu';
  camera.x = 0;
  camera.y = 108;
  effects.length = 0;
  clearInput();
  updatePhase();
  $('play-button').focus({ preventScroll: true });
});
function updateSoundButton() {
  $('sound-button').textContent = audio.enabled ? 'TON AN' : 'TON AUS';
  $('sound-button').setAttribute('aria-pressed', String(!audio.enabled));
  $('sound-button').setAttribute('aria-label', audio.enabled ? 'Ton stummschalten' : 'Ton einschalten');
  $('sound-button').title = audio.missingSamples ? 'Einige Klänge konnten nicht geladen werden. Du kannst spielen; lade die Seite für einen neuen Ladeversuch neu.' : '';
}
$('sound-button').addEventListener('click', () => {
  audio.setEnabled(!audio.enabled);
  updateSoundButton();
});
$('fullscreen-button').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await stage.requestFullscreen();
  } catch {
    game.notice = { text: 'Vollbild ist in diesem Browserfenster nicht verfügbar.', until: game.time + 4 };
  }
});
document.addEventListener('fullscreenchange', () => {
  $('fullscreen-button').setAttribute('aria-label', document.fullscreenElement ? 'Vollbild verlassen' : 'Vollbild einschalten');
});

function currentAim() {
  return pointer.inside ? pointerToWorld(canvas, camera, pointer.x, pointer.y)
    : { x: game.player.x + game.player.facing * 300, y: game.player.y + game.player.h * 0.42 };
}

function updateHud() {
  updateNightwatchHud(game);
  const p = game.player;
  const stats = weaponStats(game.inventory);
  const healthContext = $('health').getContext('2d');
  healthContext.imageSmoothingEnabled = false;
  healthContext.clearRect(0, 0, 160, 60);
  healthContext.drawImage(assets.health, Math.ceil(p.health / maxHealth(game.inventory) * 7) * 40, 0, 40, 15, 0, 0, 160, 60);
  $('health').setAttribute('aria-label', p.health + ' von ' + maxHealth(game.inventory) + ' Lebenspunkten');
  $('health-value').textContent = p.health + '/' + maxHealth(game.inventory) + ' LP' + (game.inventory.armor ? ' · ' + p.shield + ' SCHUTZ' : '');
  drawMagazine($('magazine'), assets, p, shot, game.time, stats);
  $('magazine').setAttribute('aria-label', stats.id === 'revolver' ? 'Animierte Revolvertrommel' : stats.name + ': Ladungsanzeige');
  $('ammo-label').textContent = p.reload > 0 ? 'LÄDT …' : p.ammo + ' / ' + stats.magazine;
  $('reload-progress').style.transform = 'scaleX(' + (p.reload > 0 ? 1 - p.reload / p.reloadDuration : 0) + ')';
  $('dash-progress').style.transform = 'scaleX(' + (1 - p.dashCooldown / 1.1) + ')';
  $('dash-label').textContent = p.dashCooldown > 0 ? 'AUSWEICHEN …' : 'Q · AUSWEICHEN';
  $('radiation-status').hidden = game.radiation.length === 0 && p.contamination === 0 && !game.endless;
  $('radiation-label').textContent = '☢ KONTAMINATION ' + Math.floor(p.contamination) + ' %';
  $('radiation-progress').style.transform = 'scaleX(' + p.contamination / 100 + ')';
  $('radiation-status').classList.toggle('danger', p.contamination >= 70);
  [...$('signals').children].forEach((segment, index) => segment.classList.toggle('active', game.stations[index].active));
  const objective = navigationObjective(game);
  const missionWaves = game.level.customArena?.mission.waves.length;
  const waveLabel = game.endless ? 'WELLE ' + game.endless.wave + (missionWaves ? ' / ' + missionWaves : '') : '';
  $('mission-label').textContent = game.endless ? (missionWaves ? 'EINSATZ · ' : 'NACHTWACHE · ') + waveLabel : objective.optional ? 'MARKIERTER UMWEG · M KARTE' : 'HAUPTAUFTRAG · M KARTE';
  $('objective').textContent = objective.text;
  const dx = objective.x - p.x - p.w / 2, dy = objective.y - p.y - p.h / 2;
  const bearing = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  $('objective-bearing').textContent = bearing + ' ' + Math.ceil(Math.hypot(dx, dy) / 32) + ' m';
  $('cell-status').textContent = game.carried ? '▣ ENERGIEZELLE IM GEPÄCK' : '';
  $('coins').textContent = '◈ ' + game.inventory.coins.toString().padStart(2, '0');
  $('equipment').textContent = stats.name.toUpperCase() + ' · ' + stats.tier + '/3';
  $('mission-context').textContent = game.endless ? game.endless.plan ? game.endless.plan.name + (game.endless.overload ? ' · SIGNALÜBERLASTUNG' : ' · Überlastung in ' + Math.max(0, Math.ceil(game.endless.plan.overloadAt - game.endless.elapsed)) + ' s') : 'Mira hält den Sender. Du hältst die Stellung.' : game.level.story.subtitle;
  $('chapter-label').textContent = missionWaves ? 'A' : game.endless ? '∞' : '0' + game.level.chapter;
  $('sector').textContent = game.endless ? arenaForWave(game.endless.wave, game.level).name.toUpperCase() : game.level.title.toUpperCase();
  $('run-status').textContent = game.phase === 'menu' ? 'ACHT KAPITEL · DIE LETZTE NACHT'
    : game.endless ? waveLabel + (game.level.customArena ? ' · PROBESPIEL' : ' · REKORD ' + waveRecord) + ' · ' + formatTime(game.time) : game.stations.filter(station => station.active).length + ' / ' + game.stations.length + ' SIGNALE · ' + formatTime(game.time);
  const station = nearbyStation(game);
  const nearExit = !game.endless && Math.abs(p.x - game.level.exit.x) < 90 && Math.abs(p.y + p.h - game.level.exit.floor) < 50;
  const guide = fieldHint(game);
  const device = nearbyDevice(game);
  $('hint').hidden = game.phase !== 'playing' || (!station && !nearExit && !guide && !device);
  $('hint').querySelector('kbd').textContent = !station && !nearExit && guide ? guide[0] : 'E';
  $('hint').querySelector('span').textContent = station ? station.active ? p.contamination > 0 ? 'Anzug dekontaminieren' : 'Kontrollpunkt verbunden'
    : station.started ? 'Uplink läuft · Position halten' : station.kind === 'cell' ? 'Energiezelle einsetzen'
    : station.kind === 'defend' ? 'Uplink starten' : station.name + ' reaktivieren'
    : nearExit ? exitReady(game) ? 'Ausgang öffnen' : 'Verbindung prüfen' : guide?.[1] || '';
  if (device) {
    $('hint').querySelector('kbd').textContent = 'E';
    $('hint').querySelector('span').textContent = deviceHint(device);
  } else if (station?.kind === 'repair' && !station.active) {
    $('hint').querySelector('span').textContent = 'E halten · ' + station.name + ' · ' + Math.floor(station.progress / station.duration * 100) + '%';
  } else if (station?.kind === 'escort' && !station.active) {
    $('hint').querySelector('span').textContent = station.started ? 'Archivwagen begleiten · Er wartet, wenn du dich entfernst' : 'Archivwagen starten';
  } else if (station?.kind === 'beacon' && !station.active) {
    $('hint').querySelector('span').textContent = !station.started ? 'Suchstrahl einschalten'
      : station.locked ? Math.abs(station.bearing - station.targetBearing) < .12 ? 'Kontakt! E weiter halten' : 'Loslassen und im grünen Sektor erneut E halten'
        : 'E halten, sobald der Strahl den grünen Sektor trifft';
  }
  const repair = game.endless && nearbyDamagedWall(game);
  if (game.phase === 'playing' && (repair || operationInRange(game))) {
    $('hint').hidden = false; $('hint').querySelector('kbd').textContent = 'E';
    $('hint').querySelector('span').textContent = repair ? game.inventory.coins < 3 ? 'Feldreparatur benötigt 3 Münzen'
      : repair.repairedHeld ? 'Repariert · E loslassen, um erneut zu reparieren' : 'Halten · +6 Mauerhaltbarkeit · 3 ◈ · ' + Math.min(100, Math.floor((repair.repairProgress || 0) / 1.2 * 100)) + ' %'
      : operationInstruction(game.endless.operation);
  }
  const transmission = game.phase === 'playing' && game.radio?.until > game.time;
  $('radio').hidden = !transmission;
  if (transmission && $('radio-text').textContent !== game.radio.text) {
    $('radio-text').textContent = game.radio.text;
    $('radio-name').textContent = game.radio.speaker;
    $('radio').setAttribute('aria-label', 'Funkspruch von ' + game.radio.speaker);
    $('radio-portrait').setAttribute('src', './assets/' + speakerPortrait(game.radio.speaker) + '.png');
  }
  const showNotice = game.phase === 'playing' && game.notice && game.notice.until > game.time;
  $('notice').hidden = !showNotice;
  if (showNotice && $('notice').textContent !== game.notice.text) $('notice').textContent = game.notice.text;
}

let previous = performance.now();
let accumulator = 0;
let hudPhase;
const FIXED_STEP = 1 / 120;
function frame(now) {
  const elapsed = Math.min((now - previous) / 1000, 0.1);
  previous = now;
  if (game.phase === 'playing' && hitstop <= 0) {
    accumulator += elapsed;
    while (accumulator >= FIXED_STEP) {
      step(game, { ...pending,
        axis: Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')),
        jumpHeld: keys.has('Space') || keys.has('ArrowUp'),
        crouch: keys.has('ShiftLeft') || keys.has('ShiftRight'),
        interactHeld: keys.has('KeyE'),
        shootHeld: pointer.held || keys.has('KeyF'), aim: currentAim(),
      }, FIXED_STEP);
      for (const key of Object.keys(pending)) pending[key] = false;
      consumeEvents();
      accumulator -= FIXED_STEP;
    }
    followCamera(game, camera, elapsed);
    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i];
      effect.age += elapsed;
      if (effect.type !== 'arc') {
        effect.x += effect.vx * elapsed;
        effect.y += effect.vy * elapsed;
        effect.vy += 100 * elapsed;
      }
      if (effect.age > effect.life) effects.splice(i, 1);
    }
  } else accumulator = 0;
  flash = Math.max(0, flash - elapsed);
  updatePhase();
  if (game.phase === 'playing' || game.phase === 'workshop' || hudPhase !== game.phase) {
    updateHud(); hudPhase = game.phase;
  }
  $('damage-flash').classList.toggle('visible', flash > 0);
  audio.update(game, elapsed);
  if (game.phase === 'story' || (game.phase === 'complete' && !game.level.customArena)) {
    sceneTime += elapsed; dialogueTime += elapsed;
    renderScene(canvas, game, assets, sceneTime, reducedMotion.matches);
    if (game.phase === 'story') {
      const text = game.level.story.intro[storyIndex][1];
      const revealed = reducedMotion.matches ? text.length : Math.floor(dialogueTime * 38);
      $('story-text').textContent = text.slice(0, revealed);
      $('story-next').textContent = revealed < text.length ? 'TEXT ANZEIGEN ↗'
        : storyIndex === game.level.story.intro.length - 1 ? 'LOS GEHT’S ↗' : 'WEITER ↗';
    }
  } else render(canvas, game, assets, camera, currentAim(), effects, game.phase === 'menu' ? now / 1000 : game.time, reducedMotion.matches);
  hitstop = Math.max(0, hitstop - elapsed);
  requestAnimationFrame(frame);
}

try {
  [assets, audio] = await Promise.all([loadAssets((loaded, total) => { $('load-status').textContent = 'Bilder laden · ' + loaded + ' / ' + total; }), loadAudio()]);
  $('play-button').disabled = false;
  $('chapter-start').disabled = false;
  for (const button of $('chapter-list').children) button.disabled = false;
  $('sound-button').disabled = false;
  updateSoundButton();
  $('load-status').textContent = 'Acht Kapitel · Waffen entwickeln · Nachtwache freischalten';
  audio.loaded.then(updateSoundButton);
  updatePhase();
  if (new URLSearchParams(location.search).get('arena') === 'custom') {
    try { startGame(customArenaLevel(parseArena(sessionStorage.getItem(arenaPlayKey)))); }
    catch (error) { $('load-status').textContent = 'Arena konnte nicht geöffnet werden: ' + error.message + ' Öffne den Stellungsbau und starte dort das Probespiel.'; }
  }
  requestAnimationFrame(frame);
} catch (error) {
  $('load-status').textContent = error.message + '. Bitte die Seite neu laden.';
}
