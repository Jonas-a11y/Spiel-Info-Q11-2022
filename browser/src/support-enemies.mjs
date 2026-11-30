export const flyingEnemy = enemy => ['drone', 'scout', 'mender', 'jammer', 'hunter'].includes(enemy.kind);
export const supportEnemy = enemy => enemy.kind === 'mender' || enemy.kind === 'jammer';
export function jammerInRange(game, site) {
  return game.enemies.find(enemy => enemy.kind === 'jammer' && enemy.hp > 0 && enemy.stun === 0
    && enemy.jamTime > 0 && !(game.time < enemy.spawnAt)
    && Math.hypot(enemy.x + enemy.w / 2 - site.x - 13, enemy.y + enemy.h / 2 - site.floor + 34) < 310);
}
export function updateSupport(game, enemy, dt, pace, attackPace) {
  enemy.supportFlash = Math.max(0, (enemy.supportFlash || 0) - dt);
  enemy.cooldown -= dt * attackPace;
  if (enemy.kind === 'jammer') {
    enemy.jamTime = Math.max(0, (enemy.jamTime || 0) - dt);
    if (enemy.warning > 0) {
      enemy.warning = Math.max(0, enemy.warning - dt * pace);
      if (!enemy.warning) { enemy.jamTime = 3; enemy.cooldown = 6; }
    } else if (enemy.cooldown <= 0) {
      enemy.warning = 1.1; enemy.aim = { x: enemy.x + enemy.w / 2, y: enemy.y + 100 };
    }
    return;
  }
  const target = game.enemies.filter(other => other.hp > 0 && other.hp < other.maxHp && !supportEnemy(other)
    && !(game.time < other.spawnAt) && Math.hypot(other.x - enemy.x, other.y - enemy.y) < 290)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (enemy.warning > 0) {
    enemy.warning = Math.max(0, enemy.warning - dt * pace);
    if (!enemy.warning) {
      if (target) {
        target.hp = Math.min(target.maxHp, target.hp + Math.max(1, Math.ceil(target.maxHp * .12)));
        enemy.link = { x: target.x + target.w / 2, y: target.y + target.h / 2 }; enemy.supportFlash = .5;
      }
      enemy.cooldown = 3.8;
    }
  } else if (target && enemy.cooldown <= 0) {
    enemy.aim = { x: target.x + target.w / 2, y: target.y + target.h / 2 }; enemy.warning = .9;
  }
}
