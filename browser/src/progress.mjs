import { skins, skinUnlocked } from './cosmetics.mjs';

export const progressKey = 'flucht-chapters-v3';
export function readProgress(storage) {
  const current = storage.getItem(progressKey), previous = storage.getItem('flucht-chapters-v2');
  const saved = JSON.parse(current ?? previous ?? storage.getItem('flucht-chapters') ?? '[]');
  const mapping = current !== null ? [1, 2, 3, 4, 5, 6, 7, 8] : previous !== null ? [1, 2, 4, 6, 8] : [1, 2, 6, 8];
  const completed = new Set(Array.isArray(saved) ? saved.filter(n => Number.isInteger(n) && n > 0 && n <= mapping.length).map(n => mapping[n - 1]) : []);
  const record = Number(storage.getItem('flucht-wave-record'));
  const waveRecord = Number.isSafeInteger(record) && record >= 0 ? record : 0;
  const choice = storage.getItem('flucht-skin');
  const selectedSkin = skins.some(skin => skin.id === choice && skinUnlocked(skin, completed, waveRecord)) ? choice : 'noa';
  return { completed, waveRecord, selectedSkin };
}
