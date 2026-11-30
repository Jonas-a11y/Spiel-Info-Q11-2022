import { hitEnemy } from './combat.mjs';

export const contracts = [
  { id: 'steady', name: 'Sicherer Kanal', description: 'Die reguläre Welle. Alle Systeme bleiben verfügbar.', health: 1, spawn: 1, overload: 35 },
  { id: 'lure', name: 'Lockruf', description: '25 % mehr Basisleben der Gegner, 20 % kürzere Anflugpausen. Überlastung schon nach 25 Sekunden.', health: 1.25, spawn: .8, overload: 25 },
  { id: 'silent', name: 'Dunkelfunk', description: 'Gib die EMP-Energie an ein Versorgungsboot ab. In dieser Welle steht kein EMP bereit.', health: 1, spawn: 1, overload: 35 },
];
export const contractReward = (id, wave) => id === 'lure' ? 8 + wave : id === 'silent' ? 6 + Math.floor(wave / 2) : 0;
export function selectContract(game, id) {
  if (!game.endless || game.level.customArena?.mission.waves.length || game.phase !== 'workshop' || !contracts.some(item => item.id === id)
    || (id !== 'steady' && game.endless.cleared < 3)) return false;
  game.endless.nextContract = id;
  return true;
}

export const conditions = [
  { id: 'clear', name: 'Ruhige See', description: 'Keine zusätzliche Umweltgefahr. Nutze die ganze Insel.' },
  { id: 'tide', name: 'Kontaminierte Flut', description: 'Alle 18 Sekunden überflutet verseuchtes Wasser abwechselnd einen Zugang. 2,5 Sekunden Vorwarnung. Die Mitte und Plattformen bleiben trocken.' },
  { id: 'storm', name: 'Gewitterfront', description: 'Blitze markieren deine Position 1,8 Sekunden vorher. Geh aus der Säule oder unter eine Plattform. Blitze treffen auch Maschinen.' },
];
export function conditionForWave(wave, level) {
  const authored = level?.customArena?.mission.waves[wave - 1];
  if (authored) return conditions.find(condition => condition.id === authored.weather);
  return conditions[wave <= 5 || wave % 5 === 0 || wave % 5 === 4 ? 0 : (wave - 5) % 3];
}
export function startConditions(game) {
  game.endless.weather = { ...conditionForWave(game.endless.wave, game.level), clock: 6, cycle: 0, strike: null, tide: null };
}
export function updateConditions(game, dt, damage) {
  const state = game.endless, weather = state.weather;
  if (!weather || weather.id === 'clear') return;
  weather.clock -= dt;
  if (weather.clock <= 0) {
    if (weather.id === 'tide') {
      const east = weather.cycle % 2 === 1;
      weather.tide = { x: east ? 700 : 0, y: 520, w: 420, h: 60, rate: 20, startsAt: game.time + 2.5, endsAt: game.time + 8.5, tide: true };
      game.radiation.push(weather.tide);
      weather.clock = 18;
      game.notice = { text: 'FLUTWARNUNG · ' + (east ? 'Ostzugang' : 'Westzugang') + ' räumen oder auf die Plattform springen!', until: game.time + 2.5 };
    } else {
      const x = Math.max(44, Math.min(game.level.width - 44, game.player.x + game.player.w / 2));
      const floor = Math.min(...game.terrain.filter(rect => rect.x <= x && rect.x + rect.w >= x).map(rect => rect.y));
      weather.strike = { x, floor, at: game.time + 1.8, hit: false };
      weather.clock = Math.max(7, 11 - state.wave * .12);
      game.events.push({ type: 'storm-warning', x, y: floor });
    }
    weather.cycle++;
  }
  if (weather.tide && game.time >= weather.tide.endsAt) {
    game.radiation = game.radiation.filter(zone => zone !== weather.tide);
    weather.tide = null;
  }
  const strike = weather.strike;
  if (!strike || game.time < strike.at) return;
  if (!strike.hit) {
    strike.hit = true;
    const exposed = actor => actor.x < strike.x + 42 && actor.x + actor.w > strike.x - 42 && actor.y < strike.floor;
    if (exposed(game.player)) damage(game, 1, 'Blitzschlag');
    for (const enemy of game.enemies) {
      if (enemy.hp > 0 && !(game.time < enemy.spawnAt) && exposed(enemy)) hitEnemy(game,
        { damage: enemy.maxHp * .25, armorPiercing: true }, enemy, enemy.x + enemy.w / 2, enemy.y + enemy.h / 2);
    }
    game.events.push({ type: 'lightning', x: strike.x, y: strike.floor });
  }
  if (game.time >= strike.at + .3) weather.strike = null;
}

export function conditionStatus(game) {
  const weather = game.endless?.weather;
  if (!weather || weather.id === 'clear') return '';
  if (weather.tide) return (weather.tide.x ? 'OST' : 'WEST') + (game.time < weather.tide.startsAt ? ' · FLUT IN ' + Math.ceil(weather.tide.startsAt - game.time) + ' s' : ' · KONTAMINIERT');
  if (weather.strike) return weather.strike.hit ? 'ENTLADUNG' : 'BLITZMARKIERUNG · DECKUNG SUCHEN';
  return weather.name.toUpperCase() + ' · ' + Math.ceil(weather.clock) + ' s';
}
