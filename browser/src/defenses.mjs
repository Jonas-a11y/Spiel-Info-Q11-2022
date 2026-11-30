import { overdriveMultiplier, upgradeUnlocked } from './nightwatch-upgrades.mjs';
import { flyingEnemy, supportEnemy, jammerInRange } from './support-enemies.mjs';
export const buildSites = [
  { id: 'west-wall', name: 'Westzugang', kind: 'wall', x: 370, floor: 580 },
  { id: 'east-wall', name: 'Ostzugang', kind: 'wall', x: 730, floor: 580 },
  { id: 'west-tower', name: 'Westplattform', kind: 'tower', x: 320, floor: 480 },
  { id: 'east-tower', name: 'Ostplattform', kind: 'tower', x: 780, floor: 480 },
];
export const defenseCost = site => (site.kind === 'wall' ? 5 : 10) + site.tier * 4;
export const defenseHealth = tier => 6 + tier * 4;
export const activeWalls = game => game.defenses.filter(site => site.kind === 'wall' && site.hp > 0);
export const turretTypes = [
  { unlock: 0, id: 'rapid', name: 'Salventurm', color: '#e8bd7e', damage: .7, interval: .55, range: 0, description: 'Schnellfeuer gegen Gruppen. Weniger Schaden pro Treffer.' },
  { unlock: 0, id: 'rail', name: 'Railgeschütz', color: '#e3a0a3', damage: 2.2, interval: 1.65, range: 180, description: 'Durchschlägt bis zu drei Gegner und Schilde. Kryobruch: +50 % Schaden an verlangsamten Zielen, verbraucht den Frost.' },
  { unlock: 0, id: 'cryo', name: 'Kryoturm', color: '#8edbec', damage: .65, interval: 1, range: 40, description: 'Bremst Bewegung und Angriffe getroffener Gegner für 1,8 Sekunden um 45 %.' },
  { unlock: 5, id: 'interceptor', name: 'Abfangturm', color: '#b8dfc5', damage: 0, interval: 1.15, range: -130, description: 'Fängt sichtbare feindliche Geschosse ab, bevorzugt nahe Noa. Keine Gegnerangriffe; Bodenwellen bleiben gefährlich.' },
  { unlock: 10, id: 'induction', name: 'Induktionsturm', color: '#b7c4ed', damage: 1.1, interval: 1.25, range: -50, description: 'Entladungen springen auf ein weiteres Ziel über: 70 % Schaden, bis 170 Abstand. Deckung und frontale Schilde stoppen die Kette.' },
];
export const targetModes = [{ id: 'near', name: 'Nächstes Ziel' }, { id: 'heavy', name: 'Schwere Gegner' },
  { id: 'air', name: 'Luftabwehr' }, { id: 'support', name: 'Störer & Schweißer' }];
export function setTargetMode(game, id, mode) {
  if (!game.endless || game.phase !== 'workshop' || !targetModes.some(item => item.id === mode)) return false;
  const site = game.defenses.find(site => site.id === id && site.kind === 'tower' && site.tier && site.specialization !== 'interceptor');
  if (!site) return false;
  site.targetMode = mode; return true;
}
export function nearbyDamagedWall(game) {
  const p = game.player;
  return game.defenses.find(site => site.kind === 'wall' && site.tier && site.hp < defenseHealth(site.tier)
    && (p.x + p.w <= site.x || p.x >= site.x + site.w)
    && Math.abs(p.x + p.w / 2 - site.x - 13) < 65 && Math.abs(p.y + p.h - site.floor) < 35);
}
export function repairInField(game, input, dt) {
  const wall = nearbyDamagedWall(game);
  for (const site of game.defenses) {
    if (!input.interactHeld) site.repairedHeld = false;
    if (site !== wall || !input.interactHeld || game.inventory.coins < 3 || site.repairedHeld) { site.repairProgress = 0; continue; }
    site.repairProgress = (site.repairProgress || 0) + dt;
    if (site.repairProgress < 1.2) continue;
    game.inventory.coins -= 3; site.hp = Math.min(defenseHealth(site.tier), site.hp + 6);
    site.repairProgress = 0; site.repairedHeld = true;
    game.events.push({ type: 'repair', x: site.x + 13, y: site.floor - 26 });
    game.notice = { text: site.name + ' · Feldreparatur +6 Haltbarkeit · −3 Münzen', until: game.time + 3 };
  }
}
export function towerStats(game, site) {
  const type = turretTypes.find(type => type.id === site.specialization);
  const upgrades = game.endless.research, core = site.core, rapid = site.specialization === 'rapid', rail = site.specialization === 'rail', cryo = site.specialization === 'cryo';
  const coreDamage = rail ? 1 + core * .15 : rapid && core ? .55 + core * .15 : 1;
  return { damage: (.8 + site.tier * .55) * (type?.damage ?? 1) * (1 + upgrades.capacitors * .2) * overdriveMultiplier(game) * coreDamage,
    interval: (1.3 - site.tier * .14) * (type?.interval || 1),
    range: 430 + upgrades.optics * 70 + (type?.range || 0),
    name: type?.name || 'Wachturm', color: type?.color || '#9adbd0',
    shots: site.specialization === 'interceptor' ? 1 + core : rapid && core ? 2 : 1, chain: site.specialization === 'induction' ? 1 + core : 0, pierce: rail ? 2 + core * 2 : 0,
    slow: cryo ? 1.8 + core * .4 : 0, frostRadius: cryo && core ? 55 + core * 20 : 0 };
}
export function coreUpgrade(site) {
  const cost = 18 + site.core * 10;
  if (site.kind === 'wall') return { name: 'Stoßdämpfer', description: 'Fängt 1 / 2 / 3 Schadenspunkte pro Treffer ab. Mindestens ein Schadenspunkt kommt durch. Wirkt auch gegen Brecher und Bastion.', cost };
  const specs = { rapid: ['Zwillingsläufe', 'Zwei unabhängig gezielte Geschosse pro Salve. Je 70 / 85 / 100 % Schaden in Kernstufe I / II / III.'],
    rail: ['Durchschlagkern', '+15 % Schaden und zwei weitere durchschlagene Gegner pro Kernstufe.'],
    cryo: ['Frostnetz', 'Verlangsamt auch Gegner um den Treffer. Radius 75 / 95 / 115, Dauer 2,2 / 2,6 / 3 Sekunden.'],
    interceptor: ['Prismenfächer', 'Fängt 2 / 3 / 4 feindliche Geschosse pro Aktivierung statt eines ab.'],
    induction: ['Sprungspule', 'Entladungen treffen 2 / 3 / 4 weitere Ziele statt eines. Jeder Kettentreffer verursacht 70 % Schaden.'] };
  const [name, description] = specs[site.specialization] || ['Kernmodul', 'Wähle zuerst eine Geschützspezialisierung.'];
  return { name, description, cost };
}
export function upgradeCore(game, id) {
  if (!game.endless || game.phase !== 'workshop') return false;
  const site = game.defenses.find(site => site.id === id);
  if (!site || site.tier < 3 || (site.kind === 'tower' && !site.specialization) || site.core === 3 || game.endless.cores < 1) return false;
  const upgrade = coreUpgrade(site);
  if (game.inventory.coins < upgrade.cost) return false;
  game.inventory.coins -= upgrade.cost; game.endless.cores--; site.core++;
  game.notice = { text: upgrade.name + ' · Kernstufe ' + site.core + '/3', until: game.time + 4 };
  return true;
}
export function specializeTower(game, id, specialization) {
  if (!game.endless || game.phase !== 'workshop') return false;
  const type = turretTypes.find(type => type.id === specialization);
  if (!type || !upgradeUnlocked(game, type.unlock)) return false;
  const site = game.defenses.find(site => site.id === id);
  if (!site || site.kind !== 'tower' || site.tier < 2 || site.specialization === specialization || game.inventory.coins < 8) return false;
  game.inventory.coins -= 8;
  site.specialization = specialization;
  game.notice = { text: site.name + ' · ' + towerStats(game, site).name + ' installiert', until: game.time + 4 };
  return true;
}

export function buildDefense(game, id, repair = false) {
  if (!game.endless || game.phase !== 'workshop') return false;
  const site = game.defenses.find(site => site.id === id);
  if (!site || (repair ? !site.tier || site.kind !== 'wall' || site.hp === defenseHealth(site.tier) : site.tier === 5)) return false;
  const cost = repair ? 3 : defenseCost(site);
  if (game.inventory.coins < cost) return false;
  game.inventory.coins -= cost;
  if (!repair) site.tier++;
  if (site.kind === 'wall') site.hp = defenseHealth(site.tier);
  game.notice = { text: site.name + (repair ? ' · Barrikade repariert' : ' · Baustufe ' + site.tier), until: game.time + 4 };
  return true;
}

export function damageWall(game, wall, amount) {
  wall.hp = Math.max(0, wall.hp - Math.max(1, amount - wall.core));
  wall.hit = .15;
  if (!wall.hp) {
    game.events.push({ type: 'destroyed', x: wall.x + wall.w / 2, y: wall.y + wall.h / 2 });
    game.notice = { text: wall.name + ' durchbrochen · Neben der Barrikade E halten oder in der Werkstatt reparieren', until: game.time + 4 };
  }
}

export function markTarget(game, aim) {
  const state = game.endless;
  if (!state || game.phase !== 'playing') return;
  const target = game.enemies.filter(enemy => enemy.hp > 0 && !(game.time < enemy.spawnAt))
    .map(enemy => ({ enemy, distance: Math.hypot(enemy.x + enemy.w / 2 - aim.x, enemy.y + enemy.h / 2 - aim.y) }))
    .filter(item => item.distance < 75).sort((a, b) => a.distance - b.distance)[0]?.enemy;
  state.focus = target && target !== state.focus?.target ? { target, until: game.time + 6 } : null;
  if (state.focus) game.events.push({ type: 'target-mark', x: target.x, y: target.y });
}

function interceptProjectiles(game, site, stats, segmentRect) {
  if (site.cooldown > 0) return;
  const origin = { x: site.x + 13, y: site.floor - 34 };
  const targets = game.bullets.filter(bullet => bullet.enemy && !bullet.shockwave
    && Math.hypot(bullet.x - origin.x, bullet.y - origin.y) < stats.range
    && !game.terrain.some(rect => segmentRect(origin, bullet, rect) !== null))
    .sort((a, b) => Math.hypot(a.x - game.player.x, a.y - game.player.y) - Math.hypot(b.x - game.player.x, b.y - game.player.y))
    .slice(0, stats.shots);
  if (!targets.length) return;
  site.cooldown = stats.interval; site.hit = .18;
  site.beams = targets.map(({ x, y }) => ({ x, y, until: game.time + .18 }));
  game.bullets = game.bullets.filter(bullet => !targets.includes(bullet));
  game.events.push({ type: 'intercept', ...origin });
}

export function updateDefenses(game, dt, segmentRect) {
  const focus = game.endless?.focus;
  if (focus && (focus.target.hp <= 0 || game.time >= focus.until)) game.endless.focus = null;
  for (const site of game.defenses) {
    site.hit = Math.max(0, site.hit - dt);
    if (site.kind !== 'tower' || !site.tier) continue;
    site.jammed = game.time < site.disabledUntil || !!jammerInRange(game, site);
    if (site.jammed) continue;
    const stats = towerStats(game, site);
    site.cooldown -= dt;
    if (site.specialization === 'interceptor') { interceptProjectiles(game, site, stats, segmentRect); continue; }
    const origin = { x: site.x + 13, y: site.floor - 34 };
    const targets = game.enemies.filter(enemy => enemy.hp > 0 && !(game.time < enemy.spawnAt))
      .map(enemy => ({ x: enemy.x + enemy.w / 2, y: enemy.y + enemy.h / 2, enemy }))
      .filter(target => Math.hypot(target.x - origin.x, target.y - origin.y) < stats.range
        && !game.terrain.some(rect => segmentRect(origin, target, rect) !== null))
      .sort((a, b) => Number(b.enemy === game.endless.focus?.target) - Number(a.enemy === game.endless.focus?.target)
        || (site.targetMode === 'heavy' ? b.enemy.maxHp - a.enemy.maxHp
        : site.targetMode === 'air' ? Number(flyingEnemy(b.enemy)) - Number(flyingEnemy(a.enemy))
        : site.targetMode === 'support' ? Number(supportEnemy(b.enemy)) - Number(supportEnemy(a.enemy)) : 0)
        || Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y));
    if (!targets.length) continue;
    site.angle = Math.atan2(targets[0].y - origin.y, targets[0].x - origin.x);
    if (site.cooldown > 0) continue;
    site.cooldown = stats.interval;
    site.hit = .1;
    for (let i = 0; i < stats.shots; i++) {
      const target = targets[i] || targets[0], y = origin.y + i * 5;
      const angle = Math.atan2(target.y - y, target.x - origin.x);
      game.bullets.push({ x: origin.x, y, vx: Math.cos(angle) * 700, vy: Math.sin(angle) * 700,
        damage: stats.damage, enemy: false, life: stats.range / 700 + .1, color: stats.color,
        pierce: stats.pierce, chain: stats.chain, hit: [], armorPiercing: site.specialization === 'rail', shatter: site.specialization === 'rail', slow: stats.slow, frostRadius: stats.frostRadius });
    }
    game.events.push({ type: site.specialization === 'induction' ? 'tower-arc' : 'tower-shot', ...origin });
  }
}

export function drawDefenses(ctx, game) {
  const target = game.endless?.focus?.target;
  if (target?.hp > 0) {
    ctx.save(); ctx.strokeStyle = '#bcf1d2'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]); ctx.strokeRect(target.x - 8, target.y - 8, target.w + 16, target.h + 16);
    ctx.fillStyle = '#bcf1d2'; ctx.font = '8px Courier New'; ctx.textAlign = 'center';
    ctx.fillText('FOKUS · ' + Math.ceil(game.endless.focus.until - game.time) + ' s', target.x + target.w / 2, target.y - 48);
    ctx.restore();
  }
  for (const site of game.defenses) {
    if (site.specialization === 'interceptor') for (const beam of site.beams || []) {
      if (beam.until <= game.time) continue;
      ctx.strokeStyle = '#c1ebd5'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(site.x + 13, site.floor - 34); ctx.lineTo(beam.x, beam.y); ctx.stroke();
      ctx.strokeRect(beam.x - 4, beam.y - 4, 8, 8);
    }
    ctx.save();
    ctx.translate(Math.round(site.x), site.floor);
    ctx.font = '8px Courier New'; ctx.textAlign = 'center';
    if (game.time < site.disabledUntil) { ctx.fillStyle = '#edb3aa'; ctx.fillText('BLOCKIERT · ' + Math.ceil(site.disabledUntil - game.time) + ' s', 13, -63); }
    if (!site.tier) {
      ctx.strokeStyle = '#98c8be88'; ctx.setLineDash([3, 4]); ctx.strokeRect(-6, -42, 38, 42);
      ctx.fillStyle = '#b1ccbd'; ctx.fillText(site.kind === 'wall' ? 'BAU · WALL' : 'BAU · TURM', 13, -51);
    } else if (site.kind === 'wall') {
      if (site.hp > 0) {
        ctx.fillStyle = site.hit ? '#efd7a7' : '#586e72'; ctx.fillRect(0, -52, 26, 52);
        ctx.fillStyle = '#20383e'; ctx.fillRect(4, -45, 18, 10); ctx.fillRect(4, -26, 18, 19);
        ctx.fillStyle = '#d6aa68'; for (let i = 0; i < site.tier; i++) ctx.fillRect(3 + i * 4, -32, 3, 4);
        if (site.core) {
          ctx.fillStyle = '#c9c8a0'; ctx.fillRect(-3, -48, 4, 40); ctx.fillRect(25, -48, 4, 40);
          ctx.fillStyle = '#efd69a'; for (let i = 0; i < site.core; i++) ctx.fillRect(7 + i * 5, -20, 3, 7);
        }
        ctx.fillStyle = '#233a3e'; ctx.fillRect(-5, -63, 36, 4);
        ctx.fillStyle = '#a7d3a1'; ctx.fillRect(-5, -63, 36 * site.hp / defenseHealth(site.tier), 4);
      } else { ctx.fillStyle = '#6c6460'; ctx.fillRect(-5, -9, 37, 9); ctx.fillText('DEFEKT', 13, -18); }
    } else {
      ctx.fillStyle = '#355861'; ctx.fillRect(1, -25, 24, 21); ctx.fillRect(-5, -6, 36, 6);
      const stats = towerStats(game, site);
      ctx.fillStyle = stats.color; for (let i = 0; i < site.tier; i++) ctx.fillRect(3 + i * 4, -18, 3, 5);
      if (site.core) {
        ctx.strokeStyle = '#e9d6a0'; ctx.lineWidth = 1; ctx.strokeRect(-2, -29, 30, 27);
        ctx.fillStyle = '#e9d6a0'; for (let i = 0; i < site.core; i++) ctx.fillRect(4 + i * 7, -10, 4, 4);
      }
      if (site.specialization === 'interceptor') {
        ctx.strokeStyle = stats.color; ctx.lineWidth = 2; ctx.beginPath();
        for (let i = 0; i <= 6; i++) { const angle = Math.PI / 3 * i; const x = 13 + Math.cos(angle) * 17, y = -35 + Math.sin(angle) * 17; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke(); ctx.fillStyle = site.hit ? '#f0ffe6' : '#80bcb5'; ctx.fillRect(8, -40, 10, 10);
        ctx.restore(); continue;
      }
      ctx.translate(13, -34); ctx.rotate(site.angle);
      ctx.fillStyle = '#678f92'; ctx.fillRect(-10, -8, 21, 16); ctx.fillStyle = stats.color;
      if (site.specialization === 'rapid') { ctx.fillRect(4, -7, 23, 4); ctx.fillRect(4, 3, 23, 4); }
      else if (site.specialization === 'induction') { ctx.fillRect(4, -3, 20, 6); ctx.fillRect(13, -11, 4, 22); ctx.fillRect(25, -8, 4, 16); }
      else if (site.specialization === 'rail') { ctx.fillRect(4, -3, 35, 6); ctx.fillRect(10, -7, 4, 14); }
      else { ctx.fillRect(4, -4, 23, 8); if (site.specialization === 'cryo') ctx.fillRect(21, -8, 6, 16); }
      if (site.hit) { ctx.fillStyle = '#f8dfae'; ctx.fillRect(site.specialization === 'rail' ? 39 : 27, -5, 10, 10); }
    }
    ctx.restore();
  }
}
