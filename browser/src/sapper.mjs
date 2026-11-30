import { activeWalls, damageWall } from './defenses.mjs';

export function updateSapper(game, enemy, dt, pace, damage) {
  if (enemy.warning > 0) {
    enemy.warning = Math.max(0, enemy.warning - dt * pace);
    if (!enemy.warning) {
      const origin = { x: enemy.x + enemy.w / 2, y: enemy.floor - 20 };
      const inside = actor => Math.hypot(actor.x + actor.w / 2 - origin.x, actor.y + actor.h / 2 - origin.y) < 105;
      for (const wall of activeWalls(game)) if (inside(wall)) damageWall(game, wall, 8 * enemy.damage);
      if (inside(game.player)) damage(game, 2 * enemy.damage, 'Brecher-Sprengladung');
      enemy.hp = 0;
      game.events.push({ type: 'explosion', ...origin });
    }
    return;
  }
  const walls = activeWalls(game).filter(wall => Math.abs(wall.floor - enemy.floor) < 6)
    .sort((a, b) => Math.abs(a.x - enemy.x) - Math.abs(b.x - enemy.x));
  const target = walls[0] || game.player;
  const dx = target.x + target.w / 2 - enemy.x - enemy.w / 2;
  if (Math.abs(dx) < 72 && Math.abs(target.y + target.h - enemy.floor) < 70) {
    enemy.warning = 1.4;
    enemy.aim = { x: enemy.x + enemy.w / 2, y: enemy.floor - 20 };
    game.events.push({ type: 'sapper-arm', x: enemy.x, y: enemy.y });
    return;
  }
  enemy.facing = dx < 0 ? -1 : 1;
  const x = enemy.x + enemy.facing * (65 + enemy.pace * 25) * dt * pace;
  const foot = x + (enemy.facing > 0 ? enemy.w : 0);
  if (game.terrain.some(rect => rect.x <= foot && rect.x + rect.w >= foot && Math.abs(rect.y - enemy.floor) < 6)) enemy.x = x;
}

export function drawSapper(ctx, enemy) {
  const x = Math.round(enemy.x), floor = enemy.floor;
  ctx.fillStyle = '#253d43'; ctx.fillRect(x - 2, floor - 14, 46, 14);
  ctx.fillStyle = '#71898a';
  for (let i = 0; i < 5; i++) ctx.fillRect(x + i * 9, floor - 10, 6, 6);
  ctx.fillStyle = '#986c59'; ctx.fillRect(x + 5, floor - 39, 32, 28);
  ctx.fillStyle = '#e3ad78'; ctx.fillRect(x + 8, floor - 44, 26, 7);
  ctx.fillStyle = '#233c40'; ctx.fillRect(x + 12, floor - 33, 18, 13);
  ctx.fillStyle = enemy.warning > 0 ? '#efcf8f' : '#dd9174'; ctx.fillRect(x + 17, floor - 30, 8, 7);
  ctx.fillStyle = '#a9b9ad'; ctx.fillRect(x + 18, floor - 51, 4, 7);
  ctx.font = '8px Courier New'; ctx.textAlign = 'center'; ctx.fillStyle = '#e8bb91';
  ctx.fillText('BRECHER', x + enemy.w / 2, enemy.y - 13);
  if (enemy.warning > 0) {
    ctx.save(); ctx.strokeStyle = '#e7ab79'; ctx.fillStyle = '#e7ab7917'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(x + enemy.w / 2, floor - 20, 105, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = '#f0d098';
    ctx.fillText('SPRENGLADUNG · ' + enemy.warning.toFixed(1) + ' s', x + enemy.w / 2, floor - 80);
    ctx.restore();
  }
}
