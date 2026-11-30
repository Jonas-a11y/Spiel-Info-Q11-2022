import { validateArena, arenaRect } from './custom-arena.mjs';
import { nightwatch } from './endless.mjs';
import { drawArenaProps } from './arena-props.mjs';

export const arenaLibraryKey = 'flucht-arena-library';
const libraryLimit = 24;
export function parseArenaLibrary(text) {
  if (text === null) return [];
  if (text.length > 1000000) throw new Error('Die Arenensammlung ist zu groß.');
  const saved = JSON.parse(text);
  if (!saved || saved.version !== 1 || !Array.isArray(saved.entries) || saved.entries.length > libraryLimit) throw new Error('Die gespeicherte Sammlung ist nicht lesbar. Dein Entwurf bleibt verfügbar.');
  const ids = new Set();
  return saved.entries.map(entry => {
    if (!entry || typeof entry.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(entry.id) || ids.has(entry.id)
      || !Number.isSafeInteger(entry.updatedAt) || entry.updatedAt < 0) throw new Error('Die Sammlung enthält einen ungültigen Eintrag.');
    ids.add(entry.id); return { id: entry.id, updatedAt: entry.updatedAt, arena: validateArena(entry.arena) };
  });
}
export function putArena(entries, arena, id, updatedAt) {
  const at = entries.findIndex(entry => entry.id === id);
  if (at < 0 && entries.length >= libraryLimit) throw new Error('Die Sammlung ist voll (24 Arenen). Exportiere und entferne einen Eintrag, bevor du einen weiteren sicherst.');
  const next = entries.slice(), entry = { id, updatedAt, arena: validateArena(arena) };
  if (at < 0) next.push(entry); else next[at] = entry;
  return next;
}

export function libraryEditor(getDraft, commit, status) {
  const $ = id => document.getElementById(id);
  let activeId = null, activeRevision = null, removed = null;
  const read = () => parseArenaLibrary(localStorage.getItem(arenaLibraryKey));
  function write(entries) { localStorage.setItem(arenaLibraryKey, JSON.stringify({ version: 1, entries })); }
  function renderLibrary() {
    try {
      const entries = read(), selected = $('arena-library').value;
      const placeholder = document.createElement('option'); placeholder.value = ''; placeholder.textContent = 'Gespeicherten Entwurf wählen …';
      $('arena-library').replaceChildren(placeholder, ...entries.map(entry => {
        const option = document.createElement('option'); option.value = entry.id;
        option.textContent = entry.arena.name + ' · ' + (entry.arena.mission.waves.length ? entry.arena.mission.waves.length + ' Wellen' : 'Nachtwache'); return option;
      }));
      $('arena-library').value = entries.some(entry => entry.id === selected) ? selected : '';
      $('library-count').textContent = entries.length + ' / ' + libraryLimit + ' ARENEN AUF DIESEM GERÄT';
      $('library-save').textContent = activeId ? 'ÄNDERUNGEN IN SAMMLUNG SICHERN' : 'NEU IN SAMMLUNG SICHERN';
      $('library-open').disabled = $('library-delete').disabled = !$('arena-library').value;
      $('library-restore').hidden = !removed;
      const entry = entries.find(entry => entry.id === $('arena-library').value), canvas = $('library-preview'); canvas.hidden = !entry;
      $('library-summary').textContent = entry ? entry.arena.name + ' · ' + entry.arena.platforms.length + ' Bauteile · ' + entry.arena.props.length + ' Kulissen · ' + entry.arena.mission.startCoins + ' Startmünzen · Gesichert ' + new Date(entry.updatedAt).toLocaleString('de-DE') : '';
      if (entry) {
        const ctx = canvas.getContext('2d'); ctx.setTransform(.2, 0, 0, .2, 0, 0); ctx.fillStyle = '#0c1d27'; ctx.fillRect(0, 0, 1120, 640);
        drawArenaProps(ctx, entry.arena.props);
        for (const rect of [...nightwatch.terrain, ...entry.arena.platforms.map(arenaRect)]) { ctx.fillStyle = rect.oneWay ? '#91b9a3' : '#566f70'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
        ctx.fillStyle = '#e6bd7e'; for (const site of entry.arena.sites) ctx.fillRect(site.x, site.floor - 40, 26, 40);
      }
    } catch (error) { $('library-count').textContent = error.message; }
  }
  function save(copy) {
    try {
      const id = !copy && activeId ? activeId : crypto.randomUUID(), entries = read();
      if (!copy && activeId && !entries.some(entry => entry.id === activeId)) throw new Error('Der geöffnete Eintrag wurde entfernt. Sichere deinen Entwurf als neue Kopie.');
      if (!copy && activeId && JSON.stringify(entries.find(entry => entry.id === activeId)) !== activeRevision) throw new Error('Diese Arena wurde inzwischen in einem anderen Tab geändert. Sichere deinen Stand als weitere Kopie oder öffne den neuen Stand.');
      const next = putArena(entries, getDraft(), id, Date.now());
      write(next); activeId = id; activeRevision = JSON.stringify(next.find(entry => entry.id === id)); renderLibrary(); $('arena-library').value = id; renderLibrary();
      status('In der lokalen Sammlung gesichert. Zum Weitergeben weiterhin die Arenadatei exportieren.');
    } catch (error) { status('Sammlung konnte nicht gespeichert werden: ' + error.message, true); }
  }
  $('library-save').onclick = () => save(false); $('library-copy').onclick = () => save(true);
  $('arena-library').onchange = renderLibrary;
  $('library-open').onclick = () => {
    try {
      const entry = read().find(entry => entry.id === $('arena-library').value);
      if (!entry) return;
      if (commit(entry.arena, 'Entwurf aus der Sammlung geöffnet. Den vorherigen Bauplan erreichst du über Rückgängig.')) { activeId = entry.id; activeRevision = JSON.stringify(entry); renderLibrary(); }
    } catch (error) { status(error.message, true); }
  };
  $('library-delete').onclick = () => {
    try {
      const entries = read(), id = $('arena-library').value, entry = entries.find(entry => entry.id === id);
      if (!entry) return;
      write(entries.filter(entry => entry.id !== id)); removed = entry; if (activeId === id) activeId = null;
      renderLibrary(); status('Eintrag aus der Sammlung entfernt. Dein aktueller Bauplan bleibt erhalten; Wiederherstellen ist möglich.');
    } catch (error) { status(error.message, true); }
  };
  $('library-restore').onclick = () => {
    try {
      const entries = read();
      if (entries.some(entry => entry.id === removed.id)) throw new Error('Dieser Eintrag ist bereits vorhanden.');
      write(putArena(entries, removed.arena, removed.id, removed.updatedAt)); removed = null; renderLibrary(); status('Entfernter Eintrag wiederhergestellt.');
    } catch (error) { status(error.message, true); }
  };
  window.addEventListener('storage', event => { if (event.key === arenaLibraryKey) renderLibrary(); });
  return { render: renderLibrary, detach: () => { activeId = null; activeRevision = null; } };
}
