import { waveInput } from './wave-pilot.mjs';

export function createNightwatchPilot(game) {
  const job = game.endless.operation;
  const route = job.kind === 'salvage' ? job.capsules.map(c => ({ x: c.x, floor: c.y + 27 }))
    : job.kind === 'hold' ? [{ x: 300, floor: 480 }, { x: 370, floor: 480 }, { x: 500, floor: 380 }, { x: 560, floor: 380 }]
      : [{ x: job.x, floor: job.floor }];
  let index = 0;
  return game => {
    const combat = waveInput(game), p = game.player;
    const danger = game.bullets.filter(b => b.enemy && Math.hypot(b.x - p.x, b.y - p.y - 28) < 180).length;
    const support = game.enemies.find(e => e.hp > 0 && ['jammer', 'mender'].includes(e.kind) && !(game.time < e.spawnAt) && Math.hypot(e.x - p.x, e.y - p.y) < 540);
    if (support) combat.aim = { x: support.x + support.w / 2, y: support.y + support.h / 2 };
    combat.pulsePressed = danger >= 2 || (p.health < 4 && danger > 0);
    if (job.complete || game.endless.elapsed > 32) return combat;
    if (job.relayCount > 1) route[0] = { x: job.x, floor: job.floor };
    const target = route[index], feet = p.y + p.h, gap = target.x - p.x - p.w / 2;
    const arrived = Math.abs(gap) < 20 && Math.abs(feet - target.floor) < 5 && p.grounded;
    if (arrived && index < route.length - 1) index++;
    const axis = Math.abs(gap) > 8 ? Math.sign(gap) : 0;
    const ahead = { x: p.x + (axis > 0 ? p.w : -35), y: p.y, w: 35, h: p.h };
    const obstacles = [...game.terrain, ...game.defenses.filter(site => site.kind === 'wall' && site.hp > 0)];
    const obstacle = obstacles.some(rect => !rect.oneWay && ahead.x < rect.x + rect.w && ahead.x + ahead.w > rect.x
      && ahead.y < rect.y + rect.h && ahead.y + ahead.h > rect.y + 6);
    const climb = target.floor < feet - 25 && Math.abs(gap) < 240 && game.terrain.some(rect =>
      rect.y < feet - 8 && rect.y >= feet - 130 && rect.x <= p.x + p.w + 105 && rect.x + rect.w >= p.x - 15);
    return { ...combat, axis, dashPressed: false, jumpHeld: true, jumpPressed: p.grounded && (obstacle || climb),
      interactHeld: arrived && index === route.length - 1, dropPressed: p.grounded && target.floor > feet + 50 };
  };
}
