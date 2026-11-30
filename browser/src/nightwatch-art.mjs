import { operationTarget } from './nightwatch-ops.mjs';
import { jammerInRange } from './support-enemies.mjs';
import { disruptionThreshold } from './siege-boss.mjs';

export function drawWarden(ctx, game, enemy) {
  const x = Math.round(enemy.x), y = enemy.floor, open = enemy.exposed > 0;
  const bastion = enemy.kind === 'bastion';
  const color = enemy.hp <= enemy.maxHp / 2 ? '#df9977' : bastion ? '#adb8db' : '#d3b578';
  ctx.save();
  if (enemy.lockFlash?.until > game.time) {
    ctx.strokeStyle = '#f6c7ba'; ctx.lineWidth = 4; ctx.beginPath();
    ctx.moveTo(x + 40, y - 56); ctx.lineTo(enemy.lockFlash.x, enemy.lockFlash.y); ctx.stroke();
  }
  if (enemy.warning > 0) {
    ctx.strokeStyle = '#e4b879'; ctx.fillStyle = '#e4b87916'; ctx.lineWidth = 1;
    if (enemy.pattern === 'lockdown') {
      const site = enemy.lockTarget;
      ctx.strokeStyle = '#e8b0a9'; ctx.fillStyle = '#e8b0a920';
      ctx.fillRect(site.x - 25, site.floor - 80, 76, 80); ctx.strokeRect(site.x - 25, site.floor - 80, 76, 80);
      ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.moveTo(x + 40, y - 56); ctx.lineTo(site.x + 13, site.floor - 40); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#f4c6a5'; ctx.font = '8px Courier New'; ctx.textAlign = 'center';
      ctx.fillText('VISIERT · ' + enemy.warning.toFixed(1) + ' s', site.x + 13, site.floor - 88);
      ctx.fillText(game.endless.pulseCharges ? 'KERN TREFFEN / EMP' : 'KERN TREFFEN', x + 40, y - 100);
      ctx.fillStyle = '#344956'; ctx.fillRect(x + 6, y - 90, 68, 4);
      ctx.fillStyle = '#b3ecd6'; ctx.fillRect(x + 6, y - 90, 68 * Math.min(1, enemy.disruptDamage / disruptionThreshold(enemy)), 4);
    } else if (enemy.pattern === 'ground') {
      ctx.fillRect(0, y - 23, game.level.width, 23);
      ctx.setLineDash([9, 9]); ctx.beginPath(); ctx.moveTo(0, y - 23); ctx.lineTo(game.level.width, y - 23); ctx.stroke(); ctx.setLineDash([]);
      for (let at = 60; at < game.level.width; at += 90) { ctx.beginPath(); ctx.moveTo(at - 5, y - 12); ctx.lineTo(at, y - 18); ctx.lineTo(at + 5, y - 12); ctx.stroke(); }
    } else if (enemy.pattern === 'mortar') {
      for (const target of enemy.markers) {
        ctx.beginPath(); ctx.ellipse(target.x, target.y, 58, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(target.x - 10, target.y); ctx.lineTo(target.x + 10, target.y); ctx.moveTo(target.x, target.y - 9); ctx.lineTo(target.x, target.y + 9); ctx.stroke();
      }
    } else {
      const ox = x + enemy.w / 2, oy = enemy.y + 22, angle = Math.atan2(enemy.aim.y - oy, enemy.aim.x - ox);
      ctx.setLineDash([3, 7]);
      for (let i = 0; i < enemy.shots; i++) {
        const a = angle + (i - (enemy.shots - 1) / 2) * .16;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a) * 580, oy + Math.sin(a) * 580); ctx.stroke();
      }
      ctx.setLineDash([]);
    }
  }
  ctx.translate(x, y);
  ctx.fillStyle = '#172d37'; ctx.fillRect(-5, -15, 90, 15);
  ctx.fillStyle = '#638187';
  for (let i = 0; i < 6; i++) ctx.fillRect(1 + i * 14, -12, 9, 8);
  ctx.fillStyle = '#34535b'; ctx.fillRect(4, -52, 72, 38); ctx.fillRect(13, -67, 54, 20);
  ctx.fillStyle = color; ctx.fillRect(9, -53, 62, 5); ctx.fillRect(13, -71, 16, 6); ctx.fillRect(51, -71, 16, 6);
  ctx.fillStyle = '#183641'; ctx.fillRect(24, -44, 32, 26);
  if (open) {
    ctx.fillStyle = '#aceed5'; ctx.fillRect(30, -40, 20, 18);
    ctx.fillStyle = '#eef1c7'; ctx.fillRect(37, -37, 6, 12);
  } else { ctx.fillStyle = '#7b9390'; ctx.fillRect(25, -43, 14, 24); ctx.fillRect(41, -43, 14, 24); }
  ctx.fillStyle = '#526f79'; ctx.fillRect(-3, -58, 14, 25); ctx.fillRect(69, -58, 14, 25);
  ctx.fillStyle = color; ctx.fillRect(0, -54, 7, 9); ctx.fillRect(73, -54, 7, 9);
  ctx.fillStyle = '#142b36'; ctx.fillRect(27, -64, 26, 7);
  ctx.fillStyle = enemy.warning > 0 ? '#f4d395' : '#df9a78'; ctx.fillRect(31, -62, 18, 3);
  if (bastion) {
    ctx.fillStyle = '#587181'; ctx.fillRect(2, -70, 16, 30); ctx.fillRect(62, -70, 16, 30);
    ctx.fillStyle = color;
    for (const at of [1, 61]) {
      ctx.fillRect(at, -71, 18, 4); ctx.fillRect(at, -62, 18, 3); ctx.fillRect(at, -53, 18, 3);
    }
    ctx.fillStyle = open ? '#c2f5db' : '#7286a7'; ctx.fillRect(7, -67, 6, 23); ctx.fillRect(67, -67, 6, 23);
    ctx.fillStyle = '#182e39'; ctx.fillRect(32, -55, 16, 7);
    ctx.fillStyle = '#c6b8b0'; ctx.fillRect(34, -54, 4, 5); ctx.fillRect(42, -54, 4, 5);
  }
  ctx.restore();
}

export function drawNightwatchHorizon(ctx, game, camera, time, reducedMotion) {
  if (!game.endless) return;
  ctx.save(); ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
  const dawn = Math.min(.32, Math.max(0, game.endless.wave - 10) * .016);
  const light = ctx.createLinearGradient(0, 50, 0, 420);
  light.addColorStop(0, 'rgba(93, 112, 151, ' + dawn * .6 + ')');
  light.addColorStop(.8, 'rgba(221, 169, 127, ' + dawn + ')');
  light.addColorStop(1, 'rgba(192, 164, 124, 0)');
  ctx.fillStyle = light; ctx.fillRect(0, 0, game.level.width, 450);
  for (let i = 0; i < 24; i++) {
    const x = ((i * 137 + time * (i % 2 ? 5 : -4)) % 1240 + 1240) % 1240 - 60;
    ctx.fillStyle = i % 3 ? '#557c8c38' : '#91afaa44'; ctx.fillRect(Math.round(x), 396 + (i * 17) % 136, 32 + i % 4 * 12, 2);
  }
  drawHarbour(ctx, game.endless.rescued, time);
  const arriving = !reducedMotion && game.endless.operation?.complete ? Math.min(1, (game.time - game.endless.arrivalAt) / 5) : 1;
  for (let i = 0; i < Math.min(6, game.endless.rescued); i++) {
    const last = i === Math.min(6, game.endless.rescued) - 1;
    const x = 95 + i * 166 + (last ? (1 - arriving) * 180 : 0), y = Math.round(424 + i % 3 * 19 + Math.sin(time * .6 + i) * 2);
    ctx.fillStyle = '#151f2d'; ctx.beginPath();ctx.moveTo(x, y);ctx.lineTo(x + 52, y);ctx.lineTo(x + 40, y + 12);ctx.lineTo(x + 10, y + 12);ctx.fill();
    ctx.fillStyle = '#7e938b'; ctx.fillRect(x + 16, y - 12, 23, 12);
    ctx.fillStyle = '#dac48b'; ctx.fillRect(x + 20, y - 9, 6, 5); ctx.fillRect(x + 31, y - 9, 5, 5);
    ctx.fillStyle = '#a7d2ba'; ctx.fillRect(x + 41, y - 5, 3, 3);
  }
  const angle = Math.sin(time * .15) * .4 + .55;
  ctx.fillStyle = '#afdbd00b'; ctx.beginPath(); ctx.moveTo(558, 110);
  ctx.lineTo(558 + Math.cos(angle - .15) * 650, 110 + Math.sin(angle - .15) * 650);
  ctx.lineTo(558 + Math.cos(angle + .15) * 650, 110 + Math.sin(angle + .15) * 650); ctx.fill();
  ctx.fillStyle = '#c8e6c5'; ctx.fillRect(552, 92, 12, 6);
  ctx.restore();
}

function drawHarbour(ctx, rescued, time) {
  for (const [x, y, arrivals] of [[115, 418, 3], [865, 407, 8], [635, 434, 15]]) {
    if (rescued < arrivals) continue;
    ctx.fillStyle = '#273d45'; ctx.fillRect(x - 8, y, 100, 5);
    ctx.fillStyle = '#37555a'; ctx.fillRect(x, y - 25, 72, 25);
    ctx.fillStyle = '#70867a'; ctx.fillRect(x - 4, y - 28, 80, 5);
    ctx.fillStyle = '#1c343b'; ctx.fillRect(x + 29, y - 20, 14, 20);
    ctx.fillStyle = '#b4a77b'; ctx.fillRect(x + 7, y - 18, 13, 9); ctx.fillRect(x + 50, y - 18, 13, 9);
    ctx.strokeStyle = '#697d79'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 8, y - 31); ctx.lineTo(x + 86, y - 27); ctx.stroke();
    ctx.fillStyle = '#c4b580';
    for (let lamp = 0; lamp < 5; lamp++) ctx.fillRect(x - 6 + lamp * 22, y - 30 + Math.floor(lamp / 2), 3, 3);
    if (rescued >= arrivals + 3) {
      const walker = Math.round(x + 10 + (Math.sin(time * .25 + x) + 1) * 22);
      ctx.fillStyle = '#8b9b90'; ctx.fillRect(walker, y - 9, 3, 3);
      ctx.fillStyle = '#516e70'; ctx.fillRect(walker - 1, y - 6, 5, 6);
      ctx.fillStyle = '#b5bda4'; ctx.fillRect(x + 67, y - 41, 2, 12);
      ctx.fillStyle = '#829d8d'; ctx.fillRect(x + 69, y - 41, 9, 5);
    }
  }
  if (rescued >= 20) {
    ctx.fillStyle = '#506b73'; ctx.fillRect(985, 314, 5, 57); ctx.fillRect(974, 365, 28, 8);
    ctx.fillStyle = '#8fab9d'; ctx.fillRect(977, 312, 21, 5); ctx.fillRect(981, 321, 13, 3);
    ctx.fillStyle = '#c4d8b5'; ctx.fillRect(984, 307, 7, 5);
    ctx.strokeStyle = '#95b8a047'; ctx.lineWidth = 1;
    for (const radius of [12, 20]) { ctx.beginPath(); ctx.arc(987, 310, radius, -2.8, -.35); ctx.stroke(); }
  }
}

export function drawOperation(ctx, game, time) {
  const job = game.endless?.operation;
  if (!job) return;
  ctx.save(); ctx.lineWidth = 1; ctx.textAlign = 'center'; ctx.font = '8px Courier New';
  if (job.kind === 'salvage') {
    for (const [i, item] of job.capsules.entries()) {
      if (item.collected) continue;
      const y = Math.round(item.y + Math.sin(time * 2 + i) * 2);
      ctx.fillStyle = '#9bd5b71a'; ctx.fillRect(item.x - 17, y - 20, 34, 40);
      ctx.fillStyle = '#264e51'; ctx.fillRect(item.x - 10, y - 13, 20, 26);
      ctx.strokeStyle = '#b5e4c0'; ctx.strokeRect(item.x - 10, y - 13, 20, 26);
      ctx.fillStyle = '#dbcd92'; ctx.fillRect(item.x - 5, y - 8, 10, 7); ctx.fillRect(item.x - 5, y + 4, 10, 3);
      ctx.fillStyle = '#b5e4c0'; ctx.fillText('DATEN ' + (i + 1), item.x, y - 27);
    }
  } else {
    const terminals = job.relayCount > 1 ? [265, 855] : [job.x];
    for (const x of terminals) {
      const y = job.floor, active = x === job.x, complete = job.complete || (!active && job.linked > 0);
      ctx.fillStyle = '#203b46'; ctx.fillRect(x - 17, y - 36, 34, 36);
      ctx.fillStyle = '#698b85'; ctx.fillRect(x - 19, y - 37, 38, 5); ctx.fillRect(x - 12, y - 50, 3, 13);
      ctx.fillStyle = complete ? '#dfc886' : active ? '#9bdbc6' : '#52656e'; ctx.fillRect(x - 10, y - 28, 20, 13);
      ctx.fillStyle = '#1c3e43';
      for (let n = 0; n < 3; n++) ctx.fillRect(x - 7 + n * 5, y - 25, 3, 7 - n);
      ctx.fillStyle = '#c8d8b9';
      const label = complete ? 'VERBUNDEN' : !active ? '2 · DANACH VERBINDEN'
        : job.relayCount > 1 ? 'E · RELAIS ' + (job.linked + 1) + '/2' : 'E · FUNKAUFTRAG';
      ctx.fillText(label, x, y - 63);
      ctx.fillStyle = '#1a3038'; ctx.fillRect(x - 30, y - 54, 60, 4);
      ctx.fillStyle = '#8cd9b4'; ctx.fillRect(x - 30, y - 54, 60 * (complete ? 1 : active ? job.progress / job.duration : 0), 4);
      if (job.kind === 'hold' && !job.complete) { ctx.strokeStyle = '#9ccbb94c'; ctx.setLineDash([5, 6]); ctx.strokeRect(x - 65, y - 56, 130, 56); }
    }
  }
  ctx.restore();
}
export function drawPulse(ctx, game) {
  const pulse = game.endless?.pulse;
  if (!pulse) return;
  const age = game.time - pulse.at;
  if (age > .65) return;
  ctx.save(); ctx.strokeStyle = '#abf0e2'; ctx.fillStyle = '#6dded311'; ctx.lineWidth = 3;
  ctx.globalAlpha = 1 - age / .65;
  ctx.beginPath();ctx.arc(pulse.x, pulse.y, pulse.radius * Math.min(1, age / .24), 0, Math.PI * 2);ctx.fill();ctx.stroke();
  ctx.lineWidth = 1; ctx.beginPath();ctx.arc(pulse.x, pulse.y, pulse.radius * Math.min(1, age / .4), 0, Math.PI * 2);ctx.stroke();
  ctx.restore();
}
export function drawSupportEnemy(ctx, game, enemy, time) {
  const x = Math.round(enemy.x), y = Math.round(enemy.y), jammer = enemy.kind === 'jammer';
  const color = jammer ? '#bb9ed7' : '#d7b886';
  ctx.save(); ctx.fillStyle = '#294452'; ctx.fillRect(x + 4, y + 5, 34, 17);
  ctx.fillStyle = color; ctx.fillRect(x + 11, y + 3, 20, 16);
  ctx.fillStyle = '#132a37'; ctx.fillRect(x + 16, y + 7, 10, 7);
  ctx.fillStyle = '#88aaad'; ctx.fillRect(x - 4, y + 8, 12, 5); ctx.fillRect(x + 34, y + 8, 12, 5);
  const rotor = Math.floor(time * 5) % 2;
  ctx.fillStyle = '#bdc5ae'; ctx.fillRect(x - 9 + rotor * 2, y + 3, 18 - rotor * 4, 2); ctx.fillRect(x + 34 + rotor * 2, y + 3, 18 - rotor * 4, 2);
  if (jammer) {
    ctx.fillStyle = color; ctx.fillRect(x + 13, y - 7, 3, 10); ctx.fillRect(x + 26, y - 7, 3, 10);
    if (enemy.stun === 0 && (enemy.jamTime > 0 || enemy.warning > 0)) {
      ctx.strokeStyle = enemy.warning > 0 ? '#e5bd85' : '#bd9de57a'; ctx.lineWidth = 2;
      for (const radius of [23, 33]) { ctx.beginPath();ctx.arc(x + 21, y + 10, radius, -.7, .7);ctx.stroke();ctx.beginPath();ctx.arc(x + 21, y + 10, radius, Math.PI - .7, Math.PI + .7);ctx.stroke(); }
    }
  } else { ctx.fillStyle = '#f0d2a0';ctx.fillRect(x + 19, y + 19, 4, 12);ctx.fillRect(x + 15, y + 25, 12, 3); }
  if (enemy.supportFlash > 0 && enemy.link && !enemy.stun) {
    ctx.strokeStyle = '#b3e5a5'; ctx.lineWidth = 2; ctx.beginPath();ctx.moveTo(x + 21, y + 22);ctx.lineTo(enemy.link.x, enemy.link.y);ctx.stroke();
    ctx.fillStyle = '#b3e5a5';ctx.fillRect(enemy.link.x - 5, enemy.link.y - 2, 10, 4);ctx.fillRect(enemy.link.x - 2, enemy.link.y - 5, 4, 10);
  }
  ctx.fillStyle = color;ctx.font = '8px Courier New';ctx.textAlign = 'center';
  ctx.fillText(enemy.warning > 0 ? jammer ? 'STÖRUNG LÄDT' : 'REPARIERT …' : jammer ? 'STÖRER' : 'SCHWEISSER', x + 21, y - 13);
  ctx.restore();
}
export function drawJammerLinks(ctx, game) {
  for (const site of game.defenses.filter(site => site.kind === 'tower' && site.tier)) {
    const enemy = jammerInRange(game, site);
    if (!enemy) continue;
    ctx.save();ctx.strokeStyle = '#b294d69c';ctx.lineWidth = 1;ctx.setLineDash([4, 7]);
    ctx.beginPath();ctx.moveTo(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2);ctx.lineTo(site.x + 13, site.floor - 34);ctx.stroke();
    ctx.fillStyle = '#d3b1e6';ctx.font = '8px Courier New';ctx.textAlign = 'center';ctx.fillText('GESTÖRT', site.x + 13, site.floor - 65);ctx.restore();
  }
}
export function drawOperationArrow(ctx, game, camera, objectiveArrow) {
  const job = game.endless?.operation;
  if (!job || job.complete) return;
  const target = operationTarget(job), tx = target.x - camera.x, ty = target.y - camera.y;
  if (tx > 24 && tx < 744 && ty > 24 && ty < 400) return;
  const x = Math.max(22, Math.min(746, tx));
  let y = Math.max(160, Math.min(390, ty));
  if (objectiveArrow && Math.abs(x - objectiveArrow.x) < 36 && Math.abs(y - objectiveArrow.y) < 48) {
    y = objectiveArrow.y + (objectiveArrow.y > 330 ? -52 : 52);
  }
  ctx.save();ctx.translate(x, y);ctx.fillStyle = '#173f39';ctx.fillRect(-11, -11, 22, 22);
  ctx.rotate(Math.atan2(ty - 216, tx - 384));ctx.fillStyle = '#a6e7bf';
  ctx.beginPath();ctx.moveTo(7, 0);ctx.lineTo(-4, -5);ctx.lineTo(-1, 0);ctx.lineTo(-4, 5);ctx.fill();ctx.restore();
}
