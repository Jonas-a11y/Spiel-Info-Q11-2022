export const research = [
  { id: 'optics', name: 'Zieloptik', cost: 8, max: 4, unlock: 0, description: '+70 Reichweite für alle Geschütze pro Stufe.' },
  { id: 'salvage', name: 'Bergungsteam', cost: 7, max: 4, unlock: 0, description: '+2 Bonusmünzen nach jeder Welle pro Stufe.' },
  { id: 'repairs', name: 'Reparaturdrohnen', cost: 8, max: 4, unlock: 1, description: '+3 Haltbarkeit pro Stufe für jede gebaute Barrikade in der Wellenpause, auch nach Zerstörung.' },
  { id: 'capacitors', name: 'Turmkondensatoren', cost: 10, max: 4, unlock: 2, description: '+20 % Geschützschaden pro Stufe.' },
  { id: 'medical', name: 'Feldlazarett', cost: 9, max: 3, unlock: 3, description: '+1 zusätzliche Heilung nach jeder Welle pro Stufe.' },
  { id: 'pulse', name: 'Impulsspule', cost: 12, max: 4, unlock: 4, description: '+45 EMP-Reichweite und +0,35 s Stilllegung pro Stufe. Stufe 2 und 4 geben je eine weitere Ladung pro Welle.' },
  { id: 'overdrive', name: 'Überkalibrierung', cost: 16, max: Infinity, unlock: 10, description: '+8 % Waffen- und Geschützschaden pro Stufe. Unbegrenzt weiterentwickelbar.' },
];
export const overdriveMultiplier = game => 1 + (game.endless?.research.overdrive || 0) * .08;
export const upgradeUnlocked = (game, wave) => !!game.level.customArena?.mission.waves.length || game.endless.cleared >= wave;
export const researchCost = (game, item) => item.cost + game.endless.research[item.id] * (item.id === 'overdrive' ? 8 : 5);
export function buyResearch(game, id) {
  if (!game.endless || game.phase !== 'workshop') return false;
  const item = research.find(item => item.id === id);
  if (!item || !upgradeUnlocked(game, item.unlock) || game.endless.research[id] >= item.max) return false;
  const cost = researchCost(game, item);
  if (game.inventory.coins < cost) return false;
  game.inventory.coins -= cost;
  game.endless.research[id]++;
  game.notice = { text: item.name + ' · Stufe ' + game.endless.research[id], until: game.time + 4 };
  return true;
}
