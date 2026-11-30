import { isSiegeBoss, disruptSiege } from './siege-boss.mjs';

export function segmentRect(from, to, rect) {
  let near = 0;
  let far = 1;
  for (const [axis, size] of [['x', 'w'], ['y', 'h']]) {
    const delta = to[axis] - from[axis];
    if (Math.abs(delta) < 0.000001) {
      if (from[axis] < rect[axis] || from[axis] > rect[axis] + rect[size]) return null;
    } else {
      const a = (rect[axis] - from[axis]) / delta;
      const b = (rect[axis] + rect[size] - from[axis]) / delta;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
      if (near > far) return null;
    }
  }
  return near;
}

function strike(game, bullet, target, x, y) {
  if (!bullet.armorPiercing && target.kind === 'shield' && target.warning === 0 && target.exposed === 0 && bullet.vx * target.facing < 0) {
    game.events.push({ type: 'blocked', x, y });
    return false;
  }
  const shatter = bullet.shatter && target.slow > 0;
  const armor = isSiegeBoss(target) && target.exposed === 0 && !bullet.armorPiercing ? .4 : 1;
  const damage = (bullet.damage || 1) * (shatter ? 1.5 : 1) * armor;
  target.hp = Math.max(0, target.hp - damage);
  disruptSiege(game, target, damage);
  if (shatter) { target.slow = 0; game.events.push({ type: 'shatter', x, y }); }
  target.hit = .12;
  if (bullet.slow) target.slow = bullet.slow;
  if (bullet.frostRadius) {
    for (const other of game.enemies) {
      if (other.hp > 0 && !(game.time < other.spawnAt) && Math.hypot(other.x + other.w / 2 - x, other.y + other.h / 2 - y) < bullet.frostRadius) other.slow = Math.max(other.slow, bullet.slow);
    }
    game.events.push({ type: 'frost', x, y });
  }
  game.events.push({ type: 'enemy-hit', x, y });
  if (target.hp === 0) {
    game.events.push({ type: 'destroyed', x: target.x + target.w / 2, y: target.y + target.h / 2 });
    game.coins.push({ x: target.x + target.w / 2, y: target.floor - 18, collected: false });
    if (target.elite) game.coins.push({ x: target.x + target.w / 2 + 12, y: target.floor - 28, collected: false });
    if (target.boss) game.notice = { text: game.endless ? 'Belagerungsmaschine zerstört · Baukern nach Wellenabschluss gesichert!'
      : 'Der Wächter ist ausgeschaltet. Verbinde alle Stationen und erreiche den Ausgang.', until: game.time + 4 };
  }
  return true;
}

export function hitEnemy(game, bullet, target, x, y) {
  if (!strike(game, bullet, target, x, y)) return false;
  if (!bullet.chain) return true;
  const visited = new Set([target]);
  let origin = { x: target.x + target.w / 2, y: target.y + target.h / 2 };
  for (let jump = 0; jump < bullet.chain; jump++) {
    const next = game.enemies.filter(enemy => enemy.hp > 0 && !(game.time < enemy.spawnAt) && !visited.has(enemy))
      .map(enemy => ({ enemy, x: enemy.x + enemy.w / 2, y: enemy.y + enemy.h / 2 }))
      .filter(point => Math.hypot(point.x - origin.x, point.y - origin.y) <= 170
        && !game.terrain.some(rect => segmentRect(origin, point, rect) !== null))
      .sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y))[0];
    if (!next) break;
    game.events.push({ type: 'arc', ...origin, toX: next.x, toY: next.y });
    if (!strike(game, { damage: bullet.damage * .7, vx: next.x - origin.x }, next.enemy, next.x, next.y)) break;
    visited.add(next.enemy);
    origin = { x: next.x, y: next.y };
  }
  return true;
}
