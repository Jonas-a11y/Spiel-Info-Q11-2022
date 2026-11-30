import { readProgress, progressKey } from './progress.mjs';
import { nightwatchSaveKey, decodeNightwatch, encodeNightwatch } from './nightwatch-save.mjs';
import { arenaDraftKey, validateArena, parseArena } from './custom-arena.mjs';
import { arenaLibraryKey, parseArenaLibrary } from './arena-library.mjs';
import { skins, skinUnlocked } from './cosmetics.mjs';
import { campaignSaveKey, decodeCampaign, encodeCampaign } from './campaign-save.mjs';

export const saveFileLimit = 2 * 1024 * 1024;
export const saveRevisionKey = 'flucht-save-revision';
const storageKeys = [progressKey, 'flucht-chapters', 'flucht-chapters-v2', 'flucht-wave-record', 'flucht-skin',
  campaignSaveKey, nightwatchSaveKey, arenaLibraryKey, arenaDraftKey, saveRevisionKey];

function validateSave(value) {
  if (!value || value.format !== 'flucht-save' || ![1, 2].includes(value.version)) throw new Error('Keine unterstützte FLUCHT-Sicherung. Arenadateien öffnest du im Stellungsbau.');
  const progress = value.progress;
  if (!progress || !Array.isArray(progress.chapters) || progress.chapters.length > 8
    || !progress.chapters.every(chapter => Number.isInteger(chapter) && chapter >= 1 && chapter <= 8)
    || !Number.isSafeInteger(progress.waveRecord) || progress.waveRecord < 0) throw new Error('Ungültiger Kampagnenfortschritt oder Wellenrekord.');
  const completed = new Set(progress.chapters), skin = skins.find(skin => skin.id === progress.skin);
  if (!skin || !skinUnlocked(skin, completed, progress.waveRecord)) throw new Error('Das Outfit gehört nicht zu den Freischaltungen dieser Sicherung.');
  const run = value.nightwatch === null ? null : decodeNightwatch(JSON.stringify(value.nightwatch));
  if (value.nightwatch !== null && !run) throw new Error('Die gespeicherte Nachtwache ist beschädigt.');
  const campaignData = value.version === 1 ? null : value.campaign;
  const campaign = campaignData === null ? null : decodeCampaign(JSON.stringify(campaignData));
  if (campaignData !== null && !campaign) throw new Error('Die gespeicherte Kampagne ist beschädigt.');
  const entries = parseArenaLibrary(JSON.stringify(value.arenas ?? null));
  const draft = value.draft === null ? null : validateArena(value.draft);
  return { format: 'flucht-save', version: 2,
    progress: { chapters: [...completed].sort((a, b) => a - b), waveRecord: progress.waveRecord, skin: skin.id },
    campaign: campaign ? JSON.parse(encodeCampaign(campaign)) : null,
    nightwatch: run ? JSON.parse(encodeNightwatch(run)) : null, arenas: { version: 1, entries }, draft };
}

export function parseSave(text) {
  if (typeof text !== 'string' || text.length > saveFileLimit) throw new Error('Die Sicherung ist zu groß (maximal 2 MB).');
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('Die Datei enthält keine lesbare Sicherung.'); }
  return validateSave(value);
}

export function captureSave(storage) {
  const { completed, waveRecord, selectedSkin } = readProgress(storage);
  const savedRun = storage.getItem(nightwatchSaveKey), draft = storage.getItem(arenaDraftKey), campaign = storage.getItem(campaignSaveKey);
  return validateSave({ format: 'flucht-save', version: 2,
    progress: { chapters: [...completed], waveRecord, skin: selectedSkin },
    nightwatch: savedRun === null ? null : JSON.parse(savedRun),
    campaign: campaign === null ? null : JSON.parse(campaign),
    arenas: { version: 1, entries: parseArenaLibrary(storage.getItem(arenaLibraryKey)) },
    draft: draft === null ? null : parseArena(draft) });
}

function replaceStorage(storage, values) {
  const before = storageKeys.map(key => [key, storage.getItem(key)]);
  const write = rows => {
    for (const key of storageKeys) storage.removeItem(key);
    for (const [key, value] of rows) if (value !== null) storage.setItem(key, value);
  };
  try { write(values); storage.setItem(saveRevisionKey, crypto.randomUUID()); }
  catch (error) {
    try { write(before); }
    catch { throw new Error('Der Browser verweigert den Speicherzugriff. Behalte deine Sicherungsdatei; die Wiederherstellung konnte nicht abgeschlossen werden.'); }
    throw new Error('Sichern fehlgeschlagen. Der bisherige Stand wurde wiederhergestellt: ' + error.message);
  }
  return () => replaceStorage(storage, before);
}

// Parsed imports replace only game-owned data; the revision invalidates other open tabs.
export function applySave(storage, save) {
  return replaceStorage(storage, [
    [progressKey, JSON.stringify(save.progress.chapters)], ['flucht-wave-record', String(save.progress.waveRecord)],
    ['flucht-skin', save.progress.skin], [nightwatchSaveKey, save.nightwatch === null ? null : JSON.stringify(save.nightwatch)],
    [campaignSaveKey, save.campaign === null ? null : JSON.stringify(save.campaign)],
    [arenaLibraryKey, JSON.stringify(save.arenas)], [arenaDraftKey, save.draft === null ? null : JSON.stringify(save.draft)],
  ]);
}

export function resetSaves(storage) { return replaceStorage(storage, []); }
