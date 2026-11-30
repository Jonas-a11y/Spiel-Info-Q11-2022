import { newArena, validateArena, parseArena, arenaRect, arenaDraftKey, arenaPlayKey, arenaFileLimit } from './custom-arena.mjs';
import { arenas } from './nightwatch-arenas.mjs';
import { nightwatch } from './endless.mjs';
import { buildSites } from './defenses.mjs';
import { arenaProps, drawArenaProps } from './arena-props.mjs';
import { missionEditor } from './arena-mission-editor.mjs';
import { libraryEditor } from './arena-library.mjs';
import { saveRevisionKey } from './save-file.mjs';

const $ = id => document.getElementById(id), canvas = $('arena-canvas'), ctx = canvas.getContext('2d');
const copy = value => structuredClone(value), snap = value => Math.round(value / 20) * 20;
let draft = newArena(), selected = 's:west-tower', tool = 'select', drag = null, hover = null;
const undo = [], redo = [], backgrounds = {};
const paintTools = ['deck', 'roof', 'prop'];
function status(message, error = false) { $('editor-status').textContent = message; $('editor-status').dataset.error = String(error); }
try {
  const stored = localStorage.getItem(arenaDraftKey);
  if (stored) { draft = parseArena(stored); status('Dein letzter Bauplan ist wieder da.'); }
} catch (error) { status('Gespeicherter Entwurf konnte nicht geladen werden: ' + error.message, true); }
for (const arena of arenas) {
  const img = new Image(); img.onload = draw; img.src = './assets/' + arena.background + '.png'; backgrounds[arena.id] = img;
}
const renderMission = missionEditor(() => draft, commit);
const library = libraryEditor(() => draft, commit, status);
for (const button of document.querySelectorAll('[data-editor-tab]')) {
  button.onclick = () => {
    for (const view of document.querySelectorAll('[data-editor-view]')) view.hidden = view.dataset.editorView !== button.dataset.editorTab;
    for (const tab of document.querySelectorAll('[data-editor-tab]')) tab.setAttribute('aria-pressed', String(tab === button));
    drag = null; hover = null; draw();
  };
}
window.addEventListener('storage', event => {
  if (event.key === saveRevisionKey && event.newValue) {
    sessionStorage.removeItem(arenaPlayKey);
    location.reload();
  }
});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
$('arena-prop-type').replaceChildren(...arenaProps.map(prop => { const option = document.createElement('option'); option.value = prop.id; option.textContent = prop.name; return option; }));
$('arena-prop-type').onchange = () => { chooseTool('prop'); status('Kulissenobjekt gewählt. Im Bauplan setzen oder mit Pfeilen und Enter platzieren.'); };

function save() {
  try { localStorage.setItem(arenaDraftKey, JSON.stringify(draft)); $('draft-status').textContent = '✓ Entwurf in diesem Browser gesichert.'; }
  catch { $('draft-status').textContent = 'Speichern im Browser nicht möglich. Sichere deinen Entwurf als Arenadatei.'; }
}
function commit(candidate, message, refresh = true) {
  try {
    const next = validateArena(candidate);
    if (JSON.stringify(next) !== JSON.stringify(draft)) { undo.push(copy(draft)); if (undo.length > 40) undo.shift(); redo.length = 0; draft = next; save(); }
    status(message);
    if (refresh) render();
    else { $('arena-undo').disabled = undo.length === 0; $('arena-redo').disabled = redo.length === 0; draw(); }
    return true;
  } catch (error) { status(error.message, true); render(); return false; }
}
function history(back) {
  const from = back ? undo : redo, to = back ? redo : undo;
  if (!from.length) return;
  to.push(copy(draft)); draft = from.pop(); selected = 's:west-tower'; library.detach(); save(); render(); status(back ? 'Letzte Änderung zurückgenommen.' : 'Änderung wiederhergestellt.');
}
function item(data = draft) {
  return selected.startsWith('p:') ? data.platforms[Number(selected.slice(2))] : selected.startsWith('d:') ? data.props[Number(selected.slice(2))] : data.sites.find(site => site.id === selected.slice(2));
}
function render() {
  $('arena-name').value = draft.name; $('arena-author').value = draft.author; $('arena-theme').value = draft.theme;
  const choices = [...draft.platforms.map((part, i) => ['p:' + i, (part.kind === 'deck' ? 'Steg ' : 'Deckung ') + (i + 1)]),
    ...draft.props.map((part, i) => ['d:' + i, arenaProps.find(type => type.id === part.kind).name + ' ' + (i + 1)]),
    ...buildSites.map(site => ['s:' + site.id, (site.kind === 'wall' ? 'Mauer · ' : 'Geschütz · ') + site.name])];
  if (!choices.some(([id]) => id === selected)) selected = 's:west-tower';
  $('arena-selection').replaceChildren(...choices.map(([id, name]) => { const option = document.createElement('option'); option.value = id; option.textContent = name; return option; }));
  $('arena-selection').value = selected;
  const part = item(), site = selected.startsWith('s:'), prop = selected.startsWith('d:');
  $('part-height-label').textContent = site ? 'Y / STANDFLÄCHE' : 'Y / OBERKANTE';
  $('part-x').value = part.x; $('part-y').value = site ? part.floor : part.y;
  $('part-width').value = site ? 26 : prop ? arenaProps.find(type => type.id === part.kind).w : part.w; $('part-width').disabled = site || prop;
  $('part-x').min = prop ? 32 : 100; $('part-x').max = prop ? 1088 : 980;
  if (prop) $('part-height-label').textContent = 'Y / UNTERKANTE';
  $('part-delete').disabled = site;
  $('arena-undo').disabled = undo.length === 0; $('arena-redo').disabled = redo.length === 0;
  $('part-count').textContent = String(draft.platforms.length).padStart(2, '0') + ' / 32 BAUTEILE · ' + draft.props.length + ' / 40 KULISSEN';
  renderMission(); library.render();
  draw();
}
function rectangle(rect, color, selectedPart = false) {
  ctx.fillStyle = '#183039'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.fillStyle = color; ctx.fillRect(rect.x, rect.y, rect.w, 3);
  if (!rect.oneWay) { ctx.fillStyle = color + '55'; ctx.fillRect(rect.x + 5, rect.y + rect.h, 3, 580 - rect.y - rect.h); ctx.fillRect(rect.x + rect.w - 8, rect.y + rect.h, 3, 580 - rect.y - rect.h); }
  if (selectedPart) { ctx.strokeStyle = '#fff1ba'; ctx.lineWidth = 2; ctx.strokeRect(rect.x - 4, rect.y - 5, rect.w + 8, rect.h + 10); }
}
function draw() {
  const data = drag?.candidate || draft;
  ctx.clearRect(0, 0, 1120, 640); ctx.fillStyle = '#102832'; ctx.fillRect(0, 0, 1120, 640);
  const bg = backgrounds[data.theme];
  if (bg?.complete && bg.naturalWidth) { ctx.globalAlpha = .48; ctx.drawImage(bg, 0, 0); ctx.globalAlpha = 1; }
  drawArenaProps(ctx, data.props);
  ctx.strokeStyle = '#8caf9f20'; ctx.lineWidth = 1;
  for (let x = 0; x <= 1120; x += 20) { ctx.beginPath(); ctx.moveTo(x, 200); ctx.lineTo(x, 600); ctx.stroke(); }
  for (let y = 200; y <= 600; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1120, y); ctx.stroke(); }
  ctx.font = '12px Courier New'; ctx.textAlign = 'left'; ctx.fillStyle = '#aec6b5';
  ctx.fillText('INSELSTATION NORD / ' + arenas.find(arena => arena.id === data.theme).name.toUpperCase(), 24, 35);
  ctx.fillText('1120 × 640 / RASTER 20', 24, 57);
  for (const base of nightwatch.terrain) {
    ctx.fillStyle = '#9eac8510'; ctx.fillRect(base.x, base.y - 64, base.w, 64);
    ctx.save(); ctx.beginPath(); ctx.rect(base.x, base.y - 64, base.w, 64); ctx.clip(); ctx.strokeStyle = '#aec19b28';
    for (let x = base.x - 64; x < base.x + base.w; x += 16) { ctx.beginPath(); ctx.moveTo(x, base.y); ctx.lineTo(x + 64, base.y - 64); ctx.stroke(); } ctx.restore();
    rectangle(base, '#899e8c');
  }
  data.platforms.forEach((part, index) => rectangle(arenaRect(part), part.kind === 'deck' ? '#8cc9c7' : '#d3aa74', selected === 'p:' + index));
  if (selected.startsWith('d:')) {
    const prop = item(data), size = arenaProps.find(type => type.id === prop.kind);
    ctx.strokeStyle = '#e3c18b'; ctx.setLineDash([5, 4]); ctx.strokeRect(prop.x - size.w / 2 - 4, prop.y - size.h - 4, size.w + 8, size.h + 8); ctx.setLineDash([]);
  }
  for (const [x, y] of [[265, 480], [560, 380], [855, 480]]) {
    ctx.fillStyle = '#b6dba4'; ctx.fillRect(x - 3, y - 45, 6, 42); ctx.fillRect(x - 12, y - 44, 24, 5);
    ctx.textAlign = 'center'; ctx.fillText('FUNK', x, y - 57);
  }
  for (const site of data.sites) {
    const base = buildSites.find(b => b.id === site.id), active = selected === 's:' + site.id;
    ctx.fillStyle = active ? '#e3c18b' : '#8eb4ad';
    if (base.kind === 'tower') { ctx.fillRect(site.x + 4, site.floor - 36, 18, 33); ctx.fillRect(site.x - 4, site.floor - 39, 36, 7); }
    else { ctx.fillRect(site.x, site.floor - 38, 26, 36); ctx.fillStyle = '#203d42'; for (let y = site.floor - 33; y < site.floor; y += 10) ctx.fillRect(site.x + 4, y, 18, 3); }
    ctx.strokeStyle = active ? '#fff0bc' : '#8eb4ad'; ctx.setLineDash([4, 4]); ctx.strokeRect(site.x - 5, site.floor - 54, 36, 56); ctx.setLineDash([]);
    ctx.textAlign = 'center'; ctx.fillStyle = active ? '#fff0bc' : '#8eb4ad'; ctx.fillText(base.kind === 'tower' ? 'T' : 'M', site.x + 13, site.floor + 24);
  }
  ctx.fillStyle = '#eed3a2'; ctx.fillRect(540, 530, 22, 50); ctx.fillStyle = '#132b34'; ctx.fillRect(543, 536, 16, 8);
  ctx.fillStyle = '#eed3a2'; ctx.textAlign = 'center'; ctx.fillText('NOA', 551, 522);
  ctx.fillStyle = '#e39c80'; ctx.fillText('→ ANFLUG', 68, 503); ctx.fillText('ANFLUG ←', 1048, 503);
  if (hover && paintTools.includes(tool)) {
    const part = placedPart(hover), collection = tool === 'prop' ? 'props' : 'platforms';
    const size = tool === 'prop' ? arenaProps.find(type => type.id === part.kind) : { w: part.w, h: 16 };
    const rect = { x: part.x - (tool === 'prop' ? size.w / 2 : 0), y: part.y - (tool === 'prop' ? size.h : 0), ...size };
    let valid = true;
    try { validateArena({ ...draft, [collection]: [...draft[collection], part] }); } catch { valid = false; }
    if (tool === 'prop') { ctx.globalAlpha = .65; drawArenaProps(ctx, [part]); ctx.globalAlpha = 1; }
    ctx.fillStyle = valid ? '#b3e4b830' : '#ed947f50'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = valid ? '#b3e4b8' : '#ed947f'; ctx.setLineDash([6, 4]); ctx.strokeRect(rect.x, rect.y, rect.w, rect.h); ctx.setLineDash([]);
    ctx.fillStyle = valid ? '#c7edc6' : '#ffbc9f'; ctx.fillText(valid ? 'SETZEN' : 'FREI HALTEN', Math.max(64, Math.min(1056, rect.x + rect.w / 2)), rect.y - 10);
  }
}

function chooseTool(value) {
  tool = value; hover = paintTools.includes(tool) ? { x: 480, y: 480 } : null;
  document.querySelectorAll('[data-tool]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tool === tool)));
  canvas.style.cursor = tool === 'select' ? 'grab' : 'crosshair';
  draw();
}
document.querySelectorAll('[data-tool]').forEach(button => button.onclick = () => { chooseTool(button.dataset.tool); status(tool === 'select' ? 'Bauteil, Kulisse oder Bauplatz wählen und ziehen.' : tool === 'erase' ? 'Eigenes Element zum Entfernen anklicken.' : 'In den Bauplan klicken oder mit Pfeilen und Enter setzen.'); });
function point(event) { const box = canvas.getBoundingClientRect(); return { x: (event.clientX - box.left) * 1120 / box.width, y: (event.clientY - box.top) * 640 / box.height }; }
function hit(p) {
  const site = draft.sites.find(site => p.x >= site.x - 12 && p.x <= site.x + 38 && p.y >= site.floor - 60 && p.y <= site.floor + 10);
  if (site && tool !== 'erase') return 's:' + site.id;
  for (let i = draft.platforms.length - 1; i >= 0; i--) { const part = draft.platforms[i]; if (p.x >= part.x - 5 && p.x <= part.x + part.w + 5 && Math.abs(p.y - part.y - 6) <= 18) return 'p:' + i; }
  for (let i = draft.props.length - 1; i >= 0; i--) { const prop = draft.props[i], size = arenaProps.find(type => type.id === prop.kind); if (Math.abs(p.x - prop.x) < size.w / 2 + 8 && p.y >= prop.y - size.h - 8 && p.y <= prop.y + 8) return 'd:' + i; }
  return null;
}
function moveSelected(candidate, dx, dy) {
  const part = item(candidate), original = item();
  part.x = snap(original.x + dx);
  if (selected.startsWith('p:') || selected.startsWith('d:')) {
    part.y = snap(original.y + dy);
    if (selected.startsWith('p:')) carryPlatform(candidate, original, part);
  }
  else if (selected.includes('wall')) part.floor = 580;
  else {
    const desired = original.floor + dy;
    const surfaces = [...nightwatch.terrain, ...candidate.platforms.map(arenaRect)].filter(rect => rect.x <= part.x && rect.x + rect.w >= part.x + 26);
    surfaces.sort((a, b) => Math.abs(a.y - desired) - Math.abs(b.y - desired));
    part.floor = surfaces[0] && Math.abs(surfaces[0].y - desired) < 50 ? surfaces[0].y : snap(desired);
  }
}
function carryPlatform(candidate, original, moved) {
  draft.sites.forEach((site, i) => {
    if (site.floor === original.y && site.x >= original.x && site.x + 26 <= original.x + original.w) {
      candidate.sites[i].x = site.x + moved.x - original.x; candidate.sites[i].floor = site.floor + moved.y - original.y;
    }
  });
}
function placedPart(p) { return tool === 'prop' ? { kind: $('arena-prop-type').value, x: snap(p.x), y: snap(p.y) } : { kind: tool, x: snap(p.x - 60), y: snap(p.y), w: 120 }; }
function addPart(p) {
  const candidate = copy(draft), collection = tool === 'prop' ? 'props' : 'platforms'; candidate[collection].push(placedPart(p));
  const previous = selected; selected = (tool === 'prop' ? 'd:' : 'p:') + (candidate[collection].length - 1);
  if (!commit(candidate, tool === 'prop' ? 'Kulisse gesetzt. Mit „Wählen / Ziehen“ oder den Zahlenfeldern versetzen.' : 'Bauteil gesetzt. Mit „Wählen / Ziehen“ verschieben oder Breite rechts ändern.')) { selected = previous; render(); }
}
canvas.addEventListener('pointerdown', event => {
  if (event.button !== 0) return;
  event.preventDefault(); canvas.focus({ preventScroll: true }); const p = point(event);
  if (paintTools.includes(tool)) { addPart(p); return; }
  const target = hit(p); if (!target) return; selected = target; render();
  if (tool === 'erase') { remove(); return; }
  drag = { start: p, candidate: copy(draft), moved: false }; canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  const p = point(event);
  if (!drag) { hover = p; if (paintTools.includes(tool)) draw(); return; }
  if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 8 && !drag.moved) return;
  drag.moved = true; moveSelected(drag.candidate, p.x - drag.start.x, p.y - drag.start.y); draw();
});
canvas.addEventListener('pointerup', () => { if (!drag) return; const action = drag; drag = null; if (action.moved) commit(action.candidate, 'Position übernommen.'); else draw(); });
for (const type of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(type, () => { drag = null; draw(); });
canvas.addEventListener('pointerleave', () => { hover = null; draw(); });
function remove() {
  if (selected.startsWith('s:')) { status('Die vier Bauplätze bleiben erhalten. Du kannst sie versetzen.'); return; }
  const candidate = copy(draft); candidate[selected.startsWith('p:') ? 'platforms' : 'props'].splice(Number(selected.slice(2)), 1); commit(candidate, 'Element entfernt.');
}
$('arena-selection').onchange = event => { selected = event.target.value; chooseTool('select'); render(); };
$('arena-properties').onsubmit = event => {
  event.preventDefault(); const candidate = copy(draft), part = item(candidate);
  part.x = Number($('part-x').value);
  if (selected.startsWith('p:')) { part.y = Number($('part-y').value); part.w = Number($('part-width').value); carryPlatform(candidate, item(), part); }
  else if (selected.startsWith('d:')) part.y = Number($('part-y').value);
  else part.floor = Number($('part-y').value);
  commit(candidate, 'Position übernommen.');
};
for (const [id, key] of [['arena-name', 'name'], ['arena-author', 'author'], ['arena-theme', 'theme']]) $(id).onchange = event => commit({ ...draft, [key]: event.target.value }, 'Entwurf aktualisiert.');
$('part-delete').onclick = remove; $('arena-undo').onclick = () => history(true); $('arena-redo').onclick = () => history(false);
function replaceDraft(candidate, message) { if (commit(candidate, message)) { library.detach(); library.render(); } }
$('arena-reset').onclick = () => replaceDraft(newArena(draft.theme), 'Leerer Bauplan bereit. Dein vorheriger Entwurf lässt sich rückgängig wiederherstellen.');
window.addEventListener('keydown', event => {
  if (event.target.closest('input, select, textarea')) return;
  if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') { event.preventDefault(); history(!event.shiftKey); return; }
  if (event.target !== canvas) return;
  const offset = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[event.code];
  if (paintTools.includes(tool)) {
    hover ||= { x: 480, y: 480 };
    if (offset) { event.preventDefault(); hover.x = Math.max(0, Math.min(1120, hover.x + offset[0])); hover.y = Math.max(200, Math.min(580, hover.y + offset[1])); draw(); status('Bauvorschau · X ' + placedPart(hover).x + ' / Y ' + snap(hover.y) + ' · Enter zum Setzen.'); }
    if (['Enter', 'Space'].includes(event.code)) { event.preventDefault(); if (!event.repeat) addPart(hover); }
    return;
  }
  if (['Delete', 'Backspace'].includes(event.code)) { event.preventDefault(); remove(); }
  if (offset) { event.preventDefault(); const candidate = copy(draft); moveSelected(candidate, ...offset); commit(candidate, 'Position übernommen.'); }
});
$('arena-export').onclick = () => {
  const blob = new Blob([JSON.stringify(draft, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = (draft.name.toLowerCase().replace(/[^a-z0-9äöüß-]+/gu, '-').replace(/^-|-$/g, '') || 'meine-arena') + '.flucht-arena.json';
  link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); status('Arenadatei exportiert. Zum Teilen die heruntergeladene Datei verschicken.');
};
$('arena-import').onclick = () => $('arena-file').click();
$('arena-template-load').onclick = async () => {
  const button = $('arena-template-load'); button.disabled = true;
  try {
    const response = await fetch('./arenas/' + $('arena-template').value + '.flucht-arena.json');
    if (!response.ok) throw new Error('Beispieldatei ist nicht erreichbar.');
    replaceDraft(parseArena(await response.text()), 'Beispiel übernommen. Passe es an oder probiere es direkt aus. Der vorherige Entwurf bleibt über Rückgängig erreichbar.');
  } catch (error) { status(error.message, true); }
  finally { button.disabled = false; }
};
$('arena-file').onchange = async event => {
  const file = event.target.files[0]; if (!file) return;
  try { if (file.size > arenaFileLimit) throw new Error('Die Datei ist größer als 32 KB.'); replaceDraft(parseArena(await file.text()), 'Arena geöffnet. Der bisherige Entwurf lässt sich rückgängig wiederherstellen.'); }
  catch (error) { status('Import abgelehnt: ' + error.message, true); }
  event.target.value = '';
};
$('arena-test').onclick = () => {
  try { sessionStorage.setItem(arenaPlayKey, JSON.stringify(validateArena(draft))); location.href = './index.html?arena=custom'; }
  catch (error) { status('Probespiel konnte nicht gestartet werden: ' + error.message, true); }
};
render();
