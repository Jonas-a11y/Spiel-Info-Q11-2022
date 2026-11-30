export const weapons = [
  { id: 'revolver', name: 'Revolver', evolved: 'Echos Antwort', key: '1', cost: 7, magazine: 4, damage: 1, interval: .19, reload: 1.2, pellets: 1, speed: 850, life: 1.4, color: '#d5ad72', role: 'Präzise · Stufe III durchschlägt ein weiteres Ziel' },
  { id: 'scatter', name: 'Schrotwerfer', evolved: 'Sturmbrecher', key: '2', cost: 9, magazine: 2, damage: .6, interval: .55, reload: 1.5, pellets: 4, speed: 690, life: .46, color: '#e69d73', role: 'Kurze Reichweite · Stufe III feuert sechs Splitter' },
  { id: 'carbine', name: 'Impulskarabiner', evolved: 'Nordlicht', key: '3', cost: 12, magazine: 8, damage: .5, interval: .105, reload: 1.65, pellets: 1, speed: 1000, life: .9, color: '#95dbcf', role: 'Schnelle Salven · Stufe III bekommt zwölf Ladungen' },
  { id: 'arc', name: 'Lichtbogenwerfer', evolved: 'Gewitterherz', key: '4', cost: 14, magazine: 3, damage: 1.2, interval: .5, reload: 1.8, pellets: 1, speed: 720, life: .8, color: '#bad5fb', role: 'Springt auf zwei weitere Ziele über · je 70 % Schaden · Stufe III erreicht vier weitere Ziele' },
];
export const modules = [
  { id: 'power', name: 'Wolframkern', cost: 5, max: 10, description: '+20 % Projektilschaden pro Stapel.' },
  { id: 'loader', name: 'Schnelllader', cost: 4, max: 4, description: '−12 % Nachladezeit pro Stapel.' },
  { id: 'filter', name: 'Keramikfilter', cost: 4, max: 4, description: '−15 % neue Kontamination pro Stapel.' },
  { id: 'vitality', name: 'Anzugpolster', cost: 5, max: 5, description: '+2 maximale und aktuelle Lebenspunkte pro Stapel.' },
  { id: 'armor', name: 'Schutzplatte', cost: 5, max: 4, description: '+1 Schutzpunkt. Stationen und Wellenpausen füllen ihn auf.' },
  { id: 'magnet', name: 'Bergungsmagnet', cost: 3, max: 4, description: '+35 Pixel Münzanziehung pro Stapel.' },
];

export function createInventory(saved = {}) {
  return { coins: 0, power: 0, loader: 0, filter: 0, vitality: 0, armor: 0, magnet: 0,
    rescued: false, truth: false, weapon: 'revolver', ...saved,
    weapons: { revolver: 1, scatter: 0, carbine: 0, arc: 0, ...saved.weapons } };
}
export const maxHealth = inventory => 7 + inventory.vitality * 2;
export function weaponStats(inventory, id = inventory.weapon, tier = inventory.weapons[id]) {
  const weapon = weapons.find(w => w.id === id);
  return { ...weapon, tier, name: tier === 3 ? weapon.evolved : weapon.name,
    damage: weapon.damage * (1 + inventory.power * .2) * (1 + (tier - 1) * .45),
    reload: weapon.reload * (1 - inventory.loader * .12),
    magazine: id === 'carbine' && tier === 3 ? 12 : weapon.magazine,
    pellets: id === 'scatter' && tier === 3 ? 6 : weapon.pellets,
    pierce: id === 'revolver' && tier === 3 ? 1 : 0,
    chain: id === 'arc' ? (tier === 3 ? 4 : 2) : 0 };
}
export function reloadWeapon(game) {
  const stats = weaponStats(game.inventory);
  game.player.reloadDuration = stats.reload;
  game.player.reload = stats.reload;
  game.events.push({ type: 'reload-start' });
}
export function equipWeapon(game, id) {
  if (!game.inventory.weapons[id] || game.inventory.weapon === id) return false;
  game.inventory.weapon = id;
  game.player.ammo = 0;
  reloadWeapon(game);
  return true;
}
export const moduleCost = (inventory, item) => item.cost + inventory[item.id] * 2;
export const weaponCost = (inventory, weapon) => weapon.cost + inventory.weapons[weapon.id] * 6;

export function prepareShop(game, shop) {
  game.shop = shop;
  shop.roll ??= 0;
  shop.sold ??= [];
  game.phase = 'workshop';
  game.notice = null;
}
export function shopOffers(game) {
  const seed = (game.endless?.wave || game.level.chapter) + Math.floor((game.shop?.x || 0) / 100);
  return [0, 1, 2].map(i => modules[(seed + (game.shop?.roll || 0) * 3 + i) % modules.length]);
}
export const rerollCost = game => 2 + (game.shop?.roll || 0);
export const hasModuleUpgrades = inventory => modules.some(item => inventory[item.id] < item.max);
export function rerollShop(game) {
  if (game.phase !== 'workshop' || !hasModuleUpgrades(game.inventory) || game.inventory.coins < rerollCost(game)) return false;
  game.inventory.coins -= rerollCost(game);
  game.shop.roll++;
  game.shop.sold = [];
  return true;
}
export function buyItem(game, id) {
  if (game.phase !== 'workshop') return false;
  const inv = game.inventory, weapon = weapons.find(w => w.id === id), item = modules.find(m => m.id === id);
  let cost;
  if (weapon) {
    if (inv.weapons[id] >= 3) return false;
    cost = weaponCost(inv, weapon);
  } else if (item) {
    if (!shopOffers(game).includes(item) || game.shop.sold.includes(id) || inv[id] >= item.max) return false;
    cost = moduleCost(inv, item);
  } else if (id === 'heal') {
    if (game.player.health === maxHealth(inv)) return false;
    cost = 3;
  } else return false;
  if (inv.coins < cost) return false;
  inv.coins -= cost;
  if (weapon) {
    inv.weapons[id]++;
    if (!equipWeapon(game, id)) { game.player.ammo = 0; reloadWeapon(game); }
  } else if (item) {
    inv[id]++;
    game.shop.sold.push(id);
    if (id === 'vitality') game.player.health += 2;
    if (id === 'armor') game.player.shield++;
  } else game.player.health = Math.min(maxHealth(inv), game.player.health + 4);
  game.notice = { text: weapon ? weaponStats(inv, id).name + ' · Stufe ' + inv.weapons[id]
    : item ? item.name + ' · ' + inv[id] + ' / ' + item.max : 'Lebenspunkte versorgt.', until: game.time + 4 };
  return true;
}
