import { segmentRect } from '../src/combat.mjs';

export function waveInput(game) {
  const p = game.player;
  const enemies = game.enemies.filter(e => e.hp > 0 && !(game.time < e.spawnAt));
  enemies.sort((a,b) => Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
  const target = enemies[0];
  const aim = target ? {x:target.x+target.w/2,y:target.y+target.h/2} : {x:560,y:530};
  const dx = aim.x-p.x;
  const danger = game.bullets.some(b => b.enemy && Math.hypot(b.x-p.x,b.y-p.y-28)<100);
  let axis = target && Math.abs(dx)>220 ? Math.sign(dx) : target && Math.abs(dx)<100 ? -Math.sign(dx) : 0;
  // A solid maintenance roof cannot be left with the platform-drop key.
  if (target && p.grounded && target.y > p.y + 30 && game.terrain.some(rect =>
    segmentRect({ x: p.x + p.w / 2, y: p.y + p.h * .42 }, aim, rect) !== null)) axis = Math.sign(dx);
  if(p.x<120)axis=1;if(p.x>990)axis=-1;
  const wallAhead = game.defenses.some(wall => wall.kind === 'wall' && wall.hp > 0
    && Math.abs(wall.floor - p.y - p.h) < 8
    && (axis > 0 ? wall.x >= p.x + p.w && wall.x < p.x + p.w + 50
      : axis < 0 && wall.x + wall.w <= p.x && wall.x + wall.w > p.x - 50));
  return {aim,axis,shootHeld:!!target,jumpHeld:true,jumpPressed:p.grounded&&(wallAhead||danger||target&&target.y<p.y-30),dropPressed:target&&target.y>p.y+60, dashPressed:danger&&p.dashCooldown===0};
}
