import { nightwatch, arenaFormations, arenaPressures } from './endless.mjs';
import { arenas } from './nightwatch-arenas.mjs';
import { buildSites } from './defenses.mjs';
import { arenaProps } from './arena-props.mjs';
import { conditions } from './nightwatch-conditions.mjs';

export const arenaDraftKey = 'flucht-arena-draft';
export const arenaPlayKey = 'flucht-arena-play';
export const arenaFileLimit = 32768;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const label = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max && !/[\u0000-\u001f]/u.test(value);
const message = (value, max) => typeof value === 'string' && value.length <= max && !/[\u0000-\u0008\u000b-\u001f]/u.test(value);
const emptyMission = () => ({ briefing: '', ending: '', startCoins: 12, waves: [] });
export const newArenaWave = () => ({ formation: 'assault', count: 8, pressure: 1, weather: 'clear', rescueRequired: false, message: '' });

export function newArena(theme = 'quay') {
  return { format: 'flucht-arena', version: 2, name: 'Meine Inselwache', author: '', theme,
    platforms: [], sites: buildSites.map(({ id, x, floor }) => ({ id, x, floor })), props: [], mission: emptyMission() };
}

// Files select local pieces and wave presets; they never supply code or assets.
export function validateArena(value) {
  if (!value || value.format !== 'flucht-arena' || ![1, 2].includes(value.version)) throw new Error('Das ist keine unterstützte FLUCHT-Arena (Version 1 oder 2).');
  if (!label(value.name, 48) || typeof value.author !== 'string' || value.author.length > 40 || /[\u0000-\u001f]/u.test(value.author))
    throw new Error('Name: 1–48 Zeichen; Autor: höchstens 40 Zeichen.');
  if (!arenas.some(arena => arena.id === value.theme)) throw new Error('Unbekannte Hafenkulisse.');
  if (!Array.isArray(value.platforms) || value.platforms.length > 32) throw new Error('Bis zu 32 Bauteile sind möglich.');
  const platforms = value.platforms.map(rect => {
    if (!rect || !['deck', 'roof'].includes(rect.kind) || !integer(rect.x, 100, 980) || !integer(rect.y, 240, 500)
      || !integer(rect.w, 60, 260) || rect.x + rect.w > 1020) throw new Error('Bauteile: X 100–1020, Höhe 240–500, Breite 60–260. Die Zugänge bleiben frei.');
    return { kind: rect.kind, x: rect.x, y: rect.y, w: rect.w };
  });
  const additions = platforms.map(arenaRect);
  for (const [index, rect] of additions.entries()) {
    if ([{ x: 70, y: 270, w: 85, h: 40 }, { x: 980, y: 270, w: 85, h: 40 }].some(spawn => overlap(rect, spawn)))
      throw new Error('Die beiden oberen Drohnenanflüge brauchen freien Raum.');
    if (nightwatch.terrain.some(base => overlap(rect, { ...base, y: base.y - 64, h: base.h + 64 })))
      throw new Error('Funkplattformen und Boden brauchen 64 Pixel freien Raum darüber.');
    if (additions.some((other, i) => i !== index && overlap(rect, other))) throw new Error('Bauteile dürfen sich nicht überlappen.');
  }
  if (!Array.isArray(value.sites) || value.sites.length !== buildSites.length) throw new Error('Die Arena braucht zwei Mauer- und zwei Geschützplätze.');
  const sites = buildSites.map(base => {
    const site = value.sites.find(item => item?.id === base.id);
    if (!site || !integer(site.x, 130, 960) || !integer(site.floor, 240, 580)) throw new Error('Alle vier Bauplätze müssen innerhalb der Arena liegen.');
    const body = { x: site.x, y: site.floor - 52, w: 26, h: 52 };
    const terrain = [...nightwatch.terrain, ...additions];
    if (!terrain.some(rect => rect.y === site.floor && rect.x <= site.x && rect.x + rect.w >= site.x + 26)
      || terrain.some(rect => overlap(body, rect))) throw new Error('Bauplätze brauchen festen Stand und freien Platz darüber.');
    if (base.kind === 'wall' && site.floor !== 580) throw new Error('Barrikaden stehen am Boden.');
    if (overlap(body, { x: 510, y: 500, w: 100, h: 80 })
      || [{ x: 265, y: 480 }, { x: 855, y: 480 }, { x: 560, y: 380 }].some(p => overlap(body, { x: p.x - 28, y: p.y - 60, w: 56, h: 60 })))
      throw new Error('Halte Noas Start und die drei Funkterminals frei.');
    return { id: base.id, x: site.x, floor: site.floor };
  });
  if (sites.some((site, i) => sites.some((other, j) => i !== j && Math.abs(site.x - other.x) < 42 && Math.abs(site.floor - other.floor) < 60)))
    throw new Error('Bauplätze brauchen mindestens 42 Pixel Abstand.');
  const rawProps = value.version === 1 ? [] : value.props;
  if (!Array.isArray(rawProps) || rawProps.length > 40) throw new Error('Bis zu 40 Kulissenobjekte sind möglich.');
  const props = rawProps.map(prop => {
    if (!prop || !arenaProps.some(type => type.id === prop.kind) || !integer(prop.x, 32, 1088) || !integer(prop.y, 240, 580))
      throw new Error('Kulissenobjekte brauchen einen bekannten Typ und eine Position im Bauplan.');
    return { kind: prop.kind, x: prop.x, y: prop.y };
  });
  const rawMission = value.version === 1 ? emptyMission() : value.mission;
  if (!rawMission || !message(rawMission.briefing, 360) || !message(rawMission.ending, 360) || !integer(rawMission.startCoins, 12, 120)
    || !Array.isArray(rawMission.waves) || rawMission.waves.length > 12) throw new Error('Einsatz: bis zu 12 Wellen, 12–120 Startmünzen und Texte mit höchstens 360 Zeichen.');
  const waves = rawMission.waves.map(wave => {
    if (!wave || !arenaFormations.some(type => type.id === wave.formation) || !integer(wave.count, 4, 40)
      || !integer(wave.pressure, 1, arenaPressures.length) || !conditions.some(type => type.id === wave.weather) || !message(wave.message, 180)
      || (wave.rescueRequired !== undefined && typeof wave.rescueRequired !== 'boolean'))
      throw new Error('Jede Welle braucht eine Formation, 4–40 Gegner, Stärke 1–5, Wetter, ein gültiges Funkziel und höchstens 180 Zeichen Funktext.');
    return { formation: wave.formation, count: wave.count, pressure: wave.pressure, weather: wave.weather, rescueRequired: wave.rescueRequired ?? false, message: wave.message.trim() };
  });
  const mission = { briefing: rawMission.briefing.trim(), ending: rawMission.ending.trim(), startCoins: rawMission.startCoins, waves };
  return { format: 'flucht-arena', version: 2, name: value.name.trim(), author: value.author.trim(), theme: value.theme, platforms, sites, props, mission };
}

export function parseArena(text) {
  if (typeof text !== 'string' || text.length > arenaFileLimit) throw new Error('Die Arenadatei ist zu groß (maximal 32 KB).');
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('Die Datei enthält kein gültiges Arena-JSON.'); }
  return validateArena(value);
}
export function arenaRect(rect) { return { x: rect.x, y: rect.y, w: rect.w, h: rect.kind === 'deck' ? 12 : 16, ...(rect.kind === 'deck' ? { oneWay: true } : {}) }; }

export function customArenaLevel(draft) {
  const arena = validateArena(draft), theme = arenas.find(item => item.id === arena.theme);
  return { ...nightwatch, title: arena.name, music: theme.music,
    buildSites: buildSites.map(site => ({ ...site, ...arena.sites.find(item => item.id === site.id) })),
    customArena: { ...theme, id: 'custom', style: theme.id, name: arena.name, additions: arena.platforms.map(arenaRect), props: arena.props, mission: arena.mission,
      description: 'Eigener Entwurf' + (arena.author ? ' von ' + arena.author : '') + (arena.mission.waves.length ? ' · ' + arena.mission.waves.length + ' Wellen bis zum Abschluss.' : '. Diese Stellung bleibt in allen Wellen erhalten.') },
    story: { ...nightwatch.story, place: 'STELLUNGSBAU / PROBESPIEL', subtitle: 'Dein Entwurf. Deine Verteidigung.',
      intro: [['NOA', arena.mission.briefing || 'Wir testen diese Stellung. Die Werkstatt steht bereit. Dein Kampagnenstand, deine Nachtwache und deine Rekorde bleiben erhalten. Zurück zum Entwurf kommst du oben über „Editor“.']],
      endTitle: 'Stellung gehalten.', endText: arena.mission.ending || 'Alle Wellen überstanden. Die Menschen am Kai können wieder durchatmen. Das Signal bleibt.' } };
}
