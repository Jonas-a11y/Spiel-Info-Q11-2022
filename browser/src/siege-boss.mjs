import { damageWall } from './defenses.mjs';

export const isSiegeBoss = enemy => enemy.kind === 'warden' || enemy.kind === 'bastion';
export const siegeBossName = enemy => enemy.kind === 'bastion' ? 'Bastion' : 'Leitwächter';
export const wardenAttackName = enemy => enemy.pattern === 'lockdown' ? 'BAUPLATZ VISIERT · OFFENEN KERN TREFFEN'
  : enemy.pattern === 'ground' ? 'BODENWELLE · SPRINGEN'
  : enemy.pattern === 'mortar' ? 'SPERRFEUER · MARKIERUNG VERLASSEN' : 'FÄCHERSALVE · AUSWEICHEN';
export const disruptionThreshold = enemy => Math.max(3, enemy.maxHp * .035);

export function disruptSiege(game, enemy, damage) {
  if (enemy.kind !== 'bastion' || enemy.pattern !== 'lockdown' || enemy.warning <= 0) return;
  enemy.disruptDamage += damage;
  if (enemy.disruptDamage < disruptionThreshold(enemy)) return;
  enemy.warning = 0; enemy.cooldown = 3.6; enemy.exposed = 2.8; enemy.cycle = 1;
  game.notice = { text: 'BASTION UNTERBROCHEN · Bauplatz gesichert. Der Kern bleibt offen!', until: game.time + 3 };
  game.events.push({ type: 'shatter', x: enemy.x + enemy.w / 2, y: enemy.y + 22 });
}

export function updateWarden(game, enemy, dt, pace, attackPace) {
  enemy.cooldown -= dt * attackPace;
  if (enemy.warning > 0) {
    if (enemy.pattern === 'lockdown') enemy.exposed = Math.max(enemy.exposed, enemy.warning + .1);
    enemy.warning = Math.max(0, enemy.warning - dt * pace);
    if (!enemy.warning) {
      fireWarden(game, enemy);
      enemy.exposed = 2.2; enemy.cooldown = enemy.hp <= enemy.maxHp / 2 ? 2.8 : 3.6;
      enemy.cycle = ((enemy.cycle || 0) + 1) % 3;
    }
  } else if (enemy.cooldown <= 0) {
    const p = game.player;
    enemy.aim = { x: p.x + p.w / 2, y: p.y + p.h / 2 };
    enemy.pattern = (enemy.kind === 'bastion' ? ['lockdown', 'salvo', 'ground'] : ['salvo', 'mortar', 'ground'])[enemy.cycle || 0];
    if (enemy.pattern === 'lockdown') {
      const sites = game.defenses.filter(site => site.tier && (site.kind === 'tower' || site.hp > 0))
        .sort((a, b) => b.tier - a.tier || Number(b.kind === 'tower') - Number(a.kind === 'tower'));
      const site = sites[sites.findIndex(site => site.id === enemy.lastSite) + 1] || sites[0];
      if (site) {
        enemy.lockTarget = site; enemy.lastSite = site.id; enemy.disruptDamage = 0;
        enemy.warning = 2.4; enemy.exposed = 2.5;
        game.notice = { text: 'BASTION VISIERT ' + site.name.toUpperCase() + ' · Triff ihren offenen Kern' + (game.endless.pulseCharges ? ' oder nutze EMP.' : '.'), until: game.time + 3 };
        game.events.push({ type: 'bastion-charge', x: enemy.x + enemy.w / 2, y: enemy.y });
        return;
      }
      enemy.pattern = 'mortar';
    }
    enemy.warning = enemy.pattern === 'ground' ? 1.3 : 1.1;
    enemy.shots = enemy.hp <= enemy.maxHp / 2 ? 5 : 3;
    enemy.markers = (enemy.shots === 5 ? [-90, 0, 90] : [0]).map(offset => ({
      x: Math.max(35, Math.min(game.level.width - 35, enemy.aim.x + offset)), y: p.y + p.h - 6,
    }));
    game.events.push({ type: 'warden-charge', x: enemy.x + enemy.w / 2, y: enemy.y });
  }
}

function fireWarden(game, enemy) {
  const origin = { x: enemy.x + enemy.w / 2, y: enemy.y + 22 };
  if (enemy.pattern === 'lockdown') {
    const site = enemy.lockTarget;
    if (site.kind === 'tower') site.disabledUntil = game.time + 4;
    else if (site.hp > 0) damageWall(game, site, 6 * enemy.damage);
    enemy.lockFlash = { x: site.x + 13, y: site.floor - 28, until: game.time + .35 };
    game.events.push({ type: 'warden-slam', x: site.x + 13, y: site.floor - 28 });
    return;
  } else if (enemy.pattern === 'ground') {
    for (const side of [-1, 1]) game.bullets.push({ x: origin.x + side * (enemy.w / 2 + 3), y: enemy.floor - 12,
      vx: side * 250, vy: 0, enemy: true, damage: enemy.damage, life: 5, shockwave: true });
  } else if (enemy.pattern === 'mortar') {
    for (const target of enemy.markers) {
      const flight = Math.max(.75, Math.abs(target.x - origin.x) / 300);
      game.bullets.push({ ...origin, vx: (target.x - origin.x) / flight,
        vy: (target.y - origin.y - 210 * flight * flight) / flight, gravity: 420, blast: 58, enemy: true, damage: enemy.damage, life: 5 });
    }
  } else {
    const angle = Math.atan2(enemy.aim.y - origin.y, enemy.aim.x - origin.x);
    for (let i = 0; i < enemy.shots; i++) {
      const offset = (i - (enemy.shots - 1) / 2) * .16;
      game.bullets.push({ ...origin, vx: Math.cos(angle + offset) * 320, vy: Math.sin(angle + offset) * 320, enemy: true, damage: enemy.damage, life: 4 });
    }
  }
  game.events.push({ type: enemy.pattern === 'ground' ? 'warden-slam' : 'enemy-shot', ...origin });
}
