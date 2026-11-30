import { maxHealth, prepareShop, weaponStats } from './arsenal.mjs';
import { defenseHealth } from './defenses.mjs';
import { operationPlan, pulseStats } from './nightwatch-ops.mjs';
import { transmit } from './story.mjs';
import { contracts, contractReward, startConditions } from './nightwatch-conditions.mjs';
import { applyArena, arenaForWave } from './nightwatch-arenas.mjs';
import { flyingEnemy } from './support-enemies.mjs';
import { isSiegeBoss } from './siege-boss.mjs';
const ledge = (x, y, w) => ({ x, y, w, h: 12, oneWay: true });
export const nightwatch = {
  chapter: 9, title: 'Die Nachtwache', theme: 'night', music: 'night-quay', mode: 'endless',
  width: 1120, height: 680, spawn: { x: 540, y: 524 },
  terrain: [{ x: 0, y: 580, w: 1120, h: 100 }, ledge(210, 480, 180), ledge(465, 380, 190), ledge(760, 480, 180)],
  platforms: [], stations: [], devices: [], enemies: [], coins: [], medkits: [], cells: [], radiation: [],
  exit: { x: 560, floor: 580 }, exitName: 'NACHTWACHE',
  story: { place: 'ZWEI TAGE SPÄTER / INSELSTATION NORD', subtitle: 'Solange noch ein Boot unterwegs ist.',
    intro: [['MIRA', 'Die Nordstern ist angekommen. Aber draußen suchen noch Boote nach unserem Signal. Die alten Wachmaschinen folgen ihm ebenfalls.'],
      ['NOA', 'Echo hängt wieder am Netz. Seine letzte Nachricht ist jetzt unser Rufzeichen. Ich baue Barrikaden und Geschütze – oder stecke die Münzen in meinen Anzug. Alles zugleich wird schwer.'],
      ['MIRA', 'Draußen warten noch Boote. Ihre grünen Funkaufträge bringen zusätzliche Vorräte, wenn du während einer Welle Zeit für sie findest. C löst einen EMP aus – gegen Geschosse, Schilde und Maschinen. Jede Welle lädt ihn neu.']],
    endTitle: 'Das Signal bleibt.', endText: '' },
};
const waveTypes = [
  { id: 'assault', name: 'ANSTURM', hint: 'Viele Läufer. Halte die Zugänge frei und springe über Anstürme.', kinds: ['runner', 'soldier', 'runner', 'shield'] },
  { id: 'air', name: 'LUFTANGRIFF', hint: 'Drohnen und Scouts greifen von oben an. Reichweite und Kryo helfen.', kinds: ['drone', 'soldier', 'scout', 'runner'] },
  { id: 'armored', name: 'PANZERKOLONNE', hint: 'Schildträger und Eliteeinheiten. Nutze ihre Feuerpausen oder Railgeschütze.', kinds: ['shield', 'runner', 'soldier', 'mortar'] },
  { id: 'fallout', name: 'ASCHEREGEN', hint: 'Ab Sekunde 8 wird der Boden radioaktiv. Die erhöhten Plattformen bleiben sauber.', kinds: ['spitter', 'runner', 'scout', 'soldier'] },
  { id: 'siege', name: 'BELAGERUNG', hint: 'Ein Leitwächter nähert sich. Weiche seinen Markierungen aus und triff den offenen Kern. Belohnung: 1 Baukern.', kinds: ['mortar', 'shield', 'runner', 'drone'] },
];
export const arenaFormations = [...waveTypes,
  { id: 'support', name: 'STÖRKONVOI', hint: 'Störer blockieren Geschütze, Schweißer reparieren Maschinen. Brecher suchen Barrikaden. Priorisiere ihre Begleiter.', kinds: ['jammer', 'soldier', 'mender', 'sapper', 'hunter'] },
  { id: 'bastion', name: 'BASTION', hint: 'Triff den offenen Kern während der Bauplatzmarkierung oder nutze EMP. Belohnung: 1 Baukern.', kinds: ['shield', 'runner', 'drone', 'mortar'] },
];
export const arenaPressures = [
  { name: 'Einführung', rank: 1 }, { name: 'Gefahr', rank: 4 }, { name: 'Hart', rank: 8 },
  { name: 'Belagerung', rank: 14 }, { name: 'Extrem', rank: 22 },
];
export function wavePlan(wave, contractId = 'steady', level) {
  const authored = level?.customArena?.mission.waves[wave - 1];
  const rank = authored ? arenaPressures[authored.pressure - 1].rank : wave;
  const type = authored ? arenaFormations.find(type => type.id === authored.formation)
    : wave >= 28 && wave % 10 === 8 ? arenaFormations.find(type => type.id === 'support') : waveTypes[(wave - 1) % waveTypes.length];
  if (authored) contractId = 'steady';
  const contract = contracts.find(item => item.id === contractId);
  const bastion = authored ? type.id === 'bastion' : wave >= 25 && wave % 10 === 5;
  return { ...type, ...(bastion ? { name: 'BASTION', hint: 'Die Bastion visiert deine Bauten. Triff während der Markierung ihren offenen Kern'
      + (contractId === 'silent' ? '; in diesem Einsatz steht kein EMP bereit.' : ' oder unterbrich sie mit EMP.') + ' Belohnung: 1 Baukern.' } : {}),
    id: bastion ? 'siege' : type.id, boss: bastion ? 'bastion' : type.id === 'siege' ? 'warden' : null, authored: !!authored, rescueRequired: authored?.rescueRequired || false, rank,
    wave, contract, bonus: contractReward(contractId, wave), overloadAt: contract.overload, total: authored ? authored.count : Math.min(66, 5 + wave * 3),
    health: Math.ceil(1 + rank * .5 + rank * rank * .012 + Math.max(0, rank - 10) ** 2 * .025) * contract.health,
    damage: 1 + Math.floor((rank - 1) / 15),
    interval: Math.max(.6, 2.7 - rank * .075), spawnDelay: Math.max(.38, 1.35 - rank * .05) * contract.spawn,
    eliteEvery: rank >= 3 ? Math.max(3, 8 - Math.floor(rank / 3)) : 0 };
}
export function startWave(game) {
  const state = game.endless;
  state.wave++;
  state.plan = wavePlan(state.wave, state.nextContract, game.level);
  state.nextContract = 'steady';
  applyArena(game, state.wave);
  state.total = state.plan.total;
  state.spawned = 0; state.spawnClock = 0; state.elapsed = 0; state.overload = false;
  state.cleared = state.wave - 1;
  state.collectedAtStart = game.collected;
  game.enemies = []; game.bullets = []; game.coins = []; state.focus = null;
  for (const site of game.defenses.filter(site => site.kind === 'tower')) { site.disabledUntil = 0; site.beams = []; }
  state.operation = operationPlan(state.wave);
  state.pulseCharges = state.plan.contract.id === 'silent' ? 0 : pulseStats(game).charges; state.pulseCooldown = 0; state.pulse = null;
  game.radioQueue = []; game.radio = null;
  const message = game.level.customArena?.mission.waves[state.wave - 1]?.message;
  if (message) transmit(game, 'EINSATZLEITUNG', message);
  if (!game.level.customArena && state.wave > 1 && state.wave % 5 === 1) transmit(game, 'MIRA', arenaForWave(state.wave).arrival);
  transmit(game, state.operation.boat, state.operation.text);
  game.radiation = state.plan.id === 'fallout' ? [{ x: 0, y: 508, w: game.level.width, h: 72, rate: 24, startsAt: game.time + 8 }] : [];
  startConditions(game);
  game.phase = 'playing';
  game.notice = { text: 'WELLE ' + state.wave + ' · ' + state.plan.name + ' · ' + state.plan.hint, until: game.time + 5 };
  Object.assign(game.player, { ...game.level.spawn, vx: 0, vy: 0, grounded: false });
  game.player.invincible = 1.5;
  game.player.ammo = weaponStats(game.inventory).magazine;
  game.player.reload = 0;
  game.events.push({ type: 'wave' });
}
function waveEnemyKind(plan, index) {
  if (plan.boss && index === plan.total - 1) return plan.boss;
  if (plan.authored) return plan.kinds[index % plan.kinds.length];
  if (plan.wave >= 18 && index % 11 === 7) return 'sapper';
  if (plan.wave >= 8 && index % 9 === 5) return 'jammer';
  if (plan.wave >= 6 && index % 9 === 3) return 'mender';
  if (plan.wave >= 11 && index % 7 === 2) return 'hunter';
  return plan.kinds[index % plan.kinds.length];
}
export function waveRoster(plan) {
  const roster = new Map();
  for (let index = 0; index < plan.total; index++) {
    const kind = waveEnemyKind(plan, index);
    roster.set(kind, (roster.get(kind) || 0) + 1);
  }
  return roster;
}
function spawnEnemy(game, makeEnemy) {
  const state = game.endless, plan = state.plan;
  const kind = waveEnemyKind(plan, state.spawned), boss = isSiegeBoss({ kind });
  const elite = !boss && plan.eliteEvery > 0 && (state.spawned + 1) % plan.eliteEvery === 0;
  const flying = flyingEnemy({ kind });
  const spots = boss || kind === 'sapper' ? [{ x: 35, floor: 580 }, { x: 1005, floor: 580 }] : flying ? [{ x: 80, floor: 300 }, { x: 995, floor: 300 }]
    : [{ x: 40, floor: 580 }, { x: 1030, floor: 580 }, { x: 245, floor: 480 }, { x: 820, floor: 480 }];
  spots.sort((a, b) => Math.hypot(b.x - game.player.x, b.floor - game.player.y - game.player.h)
    - Math.hypot(a.x - game.player.x, a.floor - game.player.y - game.player.h));
  const spot = spots[state.spawned % 2];
  const hp = plan.health + (kind === 'shield' || kind === 'mortar' ? 2 : 0);
  game.enemies.push(makeEnemy({ ...spot, kind, hp: Math.ceil(hp * (boss ? 7 : elite ? 1.7 : 1)),
    boss, elite, damage: plan.damage, interval: plan.interval * (elite ? .75 : 1), speed: Math.min(135, 45 + plan.rank * 3),
    pace: 1 + Math.min(.6, plan.rank * .025) + (elite ? .2 : 0),
    patrol: spot.floor === 580 ? [20, 1050] : spot.x < 500 ? [220, 345] : [770, 890],
    spawnAt: game.time + 1.2 }, 0));
  state.spawned++;
  state.spawnClock = plan.spawnDelay;
  if (boss) {
    game.notice = { text: kind === 'bastion' ? 'BASTION · Schütze deine Bauten: Triff den offenen Kern während der Zielmarkierung' + (state.pulseCharges ? ' oder nutze EMP.' : '.')
      : 'LEITWÄCHTER · Nach seinem Angriff öffnet sich der Kern.' + (state.pulseCharges ? ' EMP öffnet ihn sofort.' : ' Rail durchdringt die Panzerung.'), until: game.time + 6 };
    game.events.push({ type: 'warden-arrival', x: spot.x, y: spot.floor - 72 });
  }
}
export function updateEndless(game, dt, makeEnemy) {
  const state = game.endless;
  if (state.wave === 0) return;
  state.elapsed += dt;
  if (!state.overload && state.elapsed >= state.plan.overloadAt) {
    state.overload = true;
    game.notice = { text: 'SIGNALÜBERLASTUNG · Gegner greifen häufiger an. Beende die Welle!', until: game.time + 5 };
  }
  if (state.plan.id === 'fallout' && state.elapsed - dt < 8 && state.elapsed >= 8) {
    game.notice = { text: 'ASCHEREGEN · Verlasse den Boden und nutze die Plattformen!', until: game.time + 4 };
  }
  state.spawnClock -= dt;
  if (state.spawned < state.total && state.spawnClock <= 0 && game.enemies.filter(e => e.hp > 0).length < 18) spawnEnemy(game, makeEnemy);
  if (state.spawned === state.total && game.enemies.every(e => e.hp <= 0) && (!state.plan.rescueRequired || state.operation.complete)) {
    state.cleared = state.wave;
    const salvage = game.coins.filter(c => !c.collected).length;
    const operationReward = state.operation.complete ? state.operation.reward : 0;
    state.reward = 6 + state.wave * 2 + state.research.salvage * 2 + operationReward + state.plan.bonus;
    const coreReward = state.plan.id === 'siege' ? 1 : 0;
    state.cores += coreReward;
    state.report = { time: state.elapsed, reward: game.collected - state.collectedAtStart + state.reward + salvage, operation: state.operation.complete, coreReward, contractReward: state.plan.bonus, contract: state.plan.contract.name };
    game.inventory.coins += state.reward + salvage;
    game.collected += salvage;
    game.coins = []; game.bullets = []; game.radiation = [];
    const healing = 2 + state.research.medical;
    game.player.health = Math.min(maxHealth(game.inventory), game.player.health + healing);
    game.player.shield = game.inventory.armor;
    game.player.contamination = 0;
    for (const wall of game.defenses.filter(site => site.kind === 'wall' && site.tier)) {
      wall.hp = Math.min(defenseHealth(wall.tier), wall.hp + state.research.repairs * 3);
    }
    const finished = game.level.customArena?.mission.waves.length === state.wave;
    if (finished) game.phase = 'complete';
    else prepareShop(game, { x: 0, roll: 0, sold: [] });
    game.notice = { text: 'Welle ' + state.wave + ' bestanden · ' + state.reward + ' Bonusmünzen · +' + healing + ' Leben · Schutz erneuert', until: game.time + 5 };
    game.events.push({ type: finished ? 'complete' : 'wave-clear' });
  }
}
