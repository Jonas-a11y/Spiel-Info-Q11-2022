import { weaponStats } from './arsenal.mjs';
import { exitReady, radiationActive, uplinkInRange, enemySpread } from './world.mjs';
import { navigationObjective } from './guidance.mjs';
import { drawClues, drawBreach, drawDevices, drawBeacon } from './setpieces.mjs';
import { drawSapper } from './sapper.mjs';
import { drawArena, arenaForWave } from './nightwatch-arenas.mjs';
import { isSiegeBoss } from './siege-boss.mjs';
import { drawWeather } from './nightwatch-weather-art.mjs';
import { drawDefenses } from './defenses.mjs';
import { supportEnemy } from './support-enemies.mjs';
import { drawNightwatchHorizon, drawOperation, drawPulse, drawSupportEnemy, drawJammerLinks, drawOperationArrow, drawWarden } from './nightwatch-art.mjs';

export const VIEW_WIDTH = 768;
export const VIEW_HEIGHT = 432;

export function followCamera(game, camera, dt) {
  const target = Math.max(0, Math.min(game.level.width - VIEW_WIDTH, game.player.x - VIEW_WIDTH * 0.38));
  camera.x += (target - camera.x) * (1 - Math.exp(-dt * 8));
  const targetY = Math.max(0, Math.min(game.level.height - VIEW_HEIGHT, game.player.y - 150));
  camera.y += (targetY - camera.y) * (1 - Math.exp(-dt * 6));
}

export function pointerToWorld(canvas, camera, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: (clientX - rect.left) * VIEW_WIDTH / rect.width + Math.round(camera.x),
    y: (clientY - rect.top) * VIEW_HEIGHT / rect.height + Math.round(camera.y) };
}

function drawStations(ctx, game, assets, time) {
  if (game.endless) return;
  for (const [index, station] of game.stations.entries()) {
    if (station.kind === 'escort') {
      ctx.fillStyle = '#586f72'; ctx.fillRect(station.x - 42, station.floor - 20, 84, 13);
      ctx.fillStyle = '#182d34'; ctx.fillRect(station.x - 35, station.floor - 7, 15, 7); ctx.fillRect(station.x + 20, station.floor - 7, 15, 7);
    }
    ctx.drawImage(assets.signal, station.active ? 32 : 0, 0, 32, 48,
      station.x - 24, station.floor - 72, 48, 72);
    ctx.fillStyle = station.active ? '#a8e1a1' : '#e6ae5a';
    ctx.globalAlpha = 0.55 + Math.sin(time * 3) * 0.2;
    ctx.fillRect(station.x - 3, station.floor - 74, 6, 4);
    ctx.globalAlpha = 1;
    ctx.font = '10px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('0' + (index + 1), station.x, station.floor - 82);
    if (station.kind === 'cell' && !station.active) {
      ctx.drawImage(assets.cell, station.x + 29, station.floor - 36, 12, 18);
    }
    if (['defend', 'repair'].includes(station.kind) && station.started && !station.active) {
      ctx.save();
      ctx.strokeStyle = uplinkInRange(game, station) ? '#b0e4da90' : '#edb368';
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(station.x - 115, station.floor - 80, 230, 80);
      ctx.restore();
      ctx.fillStyle = '#172c30';
      ctx.fillRect(station.x - 40, station.floor - 102, 80, 5);
      ctx.fillStyle = '#b0e4da';
      ctx.fillRect(station.x - 40, station.floor - 102, 80 * station.progress / station.duration, 5);
      ctx.fillText(uplinkInRange(game, station) ? Math.ceil(station.duration - station.progress) + ' s'
        : 'PAUSIERT · ZURÜCK', station.x, station.floor - 112);
    }
  }
  const gate = game.level.exit;
  const ready = exitReady(game);
  ctx.drawImage(assets.gate, ready ? 96 : 0, 0, 96, 96, gate.x - 48, gate.floor - 96, 96, 96);
  ctx.fillStyle = ready ? '#b4e4a6' : '#e6ae5a';
  ctx.fillText(game.level.exitName, gate.x, gate.floor - 106);
}

function drawItems(ctx, game, assets, time) {
  for (const [index, coin] of game.coins.entries()) {
    if (coin.collected) continue;
    const frame = Math.floor(time * 10 + index * 0.7) % 8;
    ctx.drawImage(assets.coins, frame * 16, 0, 16, 16,
      Math.round(coin.x - 10), Math.round(coin.y - 10 + Math.sin(time * 3 + index) * 3), 20, 20);
  }
  for (const kit of game.medkits) {
    if (!kit.collected) ctx.drawImage(assets.medkit, kit.x - 12, kit.y - 12, 24, 21);
  }
  for (const cell of game.cells) {
    if (cell.collected) continue;
    glow(ctx, cell.x, cell.y, 55, '#78e4da60');
    ctx.drawImage(assets.cell, cell.x - 10, cell.y - 16 + Math.sin(time * 3) * 2, 20, 30);
  }
}

function drawEnemies(ctx, game, assets, time) {
  const p = game.player;
  for (const enemy of game.enemies) {
    if (enemy.hp <= 0) {
      ctx.fillStyle = '#343b30';
      ctx.fillRect(enemy.x + 4, enemy.floor - 8, enemy.w - 8, 8);
      continue;
    }
    if (game.time < enemy.spawnAt) {
      ctx.strokeStyle = '#e5bb7f'; ctx.setLineDash([4, 5]); ctx.strokeRect(enemy.x - 8, enemy.y - 10, enemy.w + 16, enemy.h + 10); ctx.setLineDash([]);
      ctx.fillStyle = '#e5bb7f'; ctx.font = '8px Courier New'; ctx.textAlign = 'center'; ctx.fillText('ANFLUG', enemy.x + enemy.w / 2, enemy.y - 18); continue;
    }
    const target = enemy.warning > 0 ? enemy.aim : { x: p.x + p.w / 2, y: p.y + p.h / 2 };
    const angle = Math.atan2(target.y - enemy.y - 18, target.x - enemy.x - enemy.w / 2);
    if (['soldier', 'shield', 'runner'].includes(enemy.kind)) {
      const walking = (enemy.kind === 'soldier' || enemy.kind === 'runner') && enemy.warning === 0;
      const image = assets[walking ? 'soldier-walk' : 'soldier-idle'];
      ctx.save();
      ctx.translate(enemy.x + enemy.w / 2, enemy.floor);
      ctx.scale(walking ? enemy.facing : Math.cos(angle) < 0 ? -1 : 1, 1);
      ctx.drawImage(image, (Math.floor(time * 9) % (walking ? 6 : 4)) * 32, 0, 32, 32, -32, -64, 64, 64);
      ctx.restore();
      if (enemy.kind === 'runner') {
        ctx.fillStyle = '#d77d61'; ctx.fillRect(enemy.x + 4, enemy.y + 15, 17, 14);
        ctx.fillStyle = '#f5c782'; ctx.fillRect(enemy.x + 8, enemy.y + 19, 8, 3);
      }
      if (enemy.kind === 'shield') {
        const guarding = enemy.warning === 0 && enemy.exposed === 0;
        ctx.fillStyle = guarding ? '#719ba6' : '#bc9263';
        ctx.fillRect(enemy.x + (enemy.facing < 0 ? -7 : 22), enemy.y + (guarding ? 7 : 32), 9, guarding ? 44 : 20);
        ctx.fillStyle = '#c3ded3'; ctx.fillRect(enemy.x + (enemy.facing < 0 ? -5 : 24), enemy.y + (guarding ? 12 : 37), 3, 10);
      }
    } else if (enemy.kind === 'sapper') {
      drawSapper(ctx, enemy);
    } else if (isSiegeBoss(enemy)) {
      drawWarden(ctx, game, enemy);
    } else if (supportEnemy(enemy)) {
      drawSupportEnemy(ctx, game, enemy, time);
    } else if (['drone', 'scout', 'hunter'].includes(enemy.kind)) {
      glow(ctx, enemy.x + enemy.w / 2, enemy.y + 20, 30, '#d4994e40');
      ctx.drawImage(assets.drone, enemy.x, enemy.y, enemy.w, enemy.h);
      if (enemy.kind === 'hunter') {
        ctx.fillStyle = '#db957c'; ctx.fillRect(enemy.x + 10, enemy.y + 7, 22, 11);
        ctx.fillStyle = '#f0d5a4'; ctx.fillRect(enemy.x + 17, enemy.y + 10, 8, 3);
        ctx.fillStyle = '#71949a'; ctx.fillRect(enemy.x - 6, enemy.y - 4, 12, 6); ctx.fillRect(enemy.x + 36, enemy.y - 4, 12, 6);
        ctx.fillStyle = '#e2ae94'; ctx.font = '8px Courier New'; ctx.textAlign = 'center'; ctx.fillText('SUCHER', enemy.x + enemy.w / 2, enemy.y - 13);
      }
      if (enemy.kind === 'scout') {
        ctx.fillStyle = '#b8e7da';
        ctx.fillRect(enemy.x + 9, enemy.y + 10, 6, 4); ctx.fillRect(enemy.x + 28, enemy.y + 10, 6, 4);
        ctx.strokeStyle = '#779aa5'; ctx.beginPath();ctx.moveTo(enemy.x + 5, enemy.y);ctx.lineTo(enemy.x - 5, enemy.y - 8);ctx.moveTo(enemy.x + 37, enemy.y);ctx.lineTo(enemy.x + 47, enemy.y - 8);ctx.stroke();
      }
    } else if (enemy.kind === 'spitter') {
      ctx.fillStyle = '#477e68'; ctx.fillRect(enemy.x + 3, enemy.y + 18, 35, 28);
      ctx.fillStyle = '#98be77'; ctx.fillRect(enemy.x + 7, enemy.y + 6, 27, 20);
      ctx.fillStyle = '#1c3932'; ctx.fillRect(enemy.x + 12, enemy.y + 12, 17, 9);
      ctx.fillStyle = '#c9db8a'; ctx.fillRect(enemy.x + (target.x < enemy.x ? 0 : 30), enemy.y + 17, 12, 6);
      ctx.fillStyle = '#294e46'; ctx.fillRect(enemy.x, enemy.floor - 9, 42, 9);
    } else {
      ctx.save();
      ctx.translate(enemy.x + enemy.w / 2, enemy.y);
      if (Math.cos(angle) > 0) ctx.scale(-1, 1);
      ctx.drawImage(assets.turret, -enemy.w / 2 - 3, 0, enemy.w + 6, enemy.h);
      ctx.restore();
      ctx.save();
      ctx.translate(enemy.x + enemy.w / 2, enemy.y + 18);
      ctx.rotate(angle + Math.PI);
      if (Math.cos(angle) > 0) ctx.scale(1, -1);
      const scale = enemy.boss ? 1.2 : 1;
      ctx.drawImage(assets['turret-barrel'], -32 * scale, -19 * scale, 36 * scale, 38 * scale);
      ctx.restore();
    }
    if (enemy.kind === 'mortar') {
      ctx.fillStyle = '#c88e67'; ctx.fillRect(enemy.x + 9, enemy.y + 12, enemy.w - 18, 9);
      ctx.fillStyle = '#526e76'; ctx.fillRect(enemy.x + 11, enemy.y - 15, 12, 27);
      if (enemy.warning > 0) {ctx.strokeStyle = '#eeae69';ctx.lineWidth = 2;ctx.beginPath();ctx.ellipse(target.x, target.y + 28, 65, 13, 0, 0, Math.PI * 2);ctx.stroke();}
    }
    if (enemy.hit > 0) {
      ctx.fillStyle = '#fff5d87f';
      ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
    }
    if (enemy.elite) {
      ctx.strokeStyle = '#dd9479'; ctx.lineWidth = 2; ctx.strokeRect(enemy.x - 3, enemy.y - 3, enemy.w + 6, enemy.h + 3);
      ctx.fillStyle = '#f0bf92'; ctx.font = '8px Courier New'; ctx.textAlign = 'center'; ctx.fillText('ELITE', enemy.x + enemy.w / 2, enemy.y - 31);
    }
    if (enemy.slow > 0) {
      ctx.fillStyle = '#83daed55'; ctx.fillRect(enemy.x - 2, enemy.y, enemy.w + 4, enemy.h);
      ctx.fillStyle = '#b1eff2'; ctx.fillRect(enemy.x + enemy.w / 2 - 4, enemy.floor - 4, 8, 4);
    }
    if (enemy.stun > 0) {
      ctx.strokeStyle = '#a6eadd'; ctx.lineWidth = 1; ctx.strokeRect(enemy.x - 4, enemy.y - 2, enemy.w + 8, enemy.h + 4);
      ctx.fillStyle = '#b2f1dd'; ctx.font = '8px Courier New'; ctx.textAlign = 'center'; ctx.fillText('EMP', enemy.x + enemy.w / 2, enemy.y - 39);
    }
    if (enemy.warning > 0 && !supportEnemy(enemy) && !isSiegeBoss(enemy) && enemy.kind !== 'sapper') {
      ctx.save();
      ctx.strokeStyle = '#f6ad56';
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([3, 7]);
      const reach = Math.hypot(target.x - enemy.x - enemy.w / 2, target.y - enemy.y - 18);
      for (const spread of enemySpread(enemy)) {
        ctx.beginPath();
        ctx.moveTo(enemy.x + enemy.w / 2, enemy.y + 18);
        ctx.lineTo(enemy.x + enemy.w / 2 + Math.cos(angle + spread) * reach,
          enemy.y + 18 + Math.sin(angle + spread) * reach);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = Math.sin(time * 7) > 0 ? '#f9e2a4' : '#d4773b';
      ctx.fillRect(enemy.x + enemy.w / 2 - 3, enemy.y - 15, 6, 10);
      ctx.fillRect(enemy.x + enemy.w / 2 - 3, enemy.y - 2, 6, 3);
    }
    if (enemy.hp < enemy.maxHp || enemy.boss) {
      ctx.fillStyle = '#121e1b';
      ctx.fillRect(enemy.x - 3, enemy.y - 25, enemy.w + 6, 5);
      ctx.fillStyle = enemy.boss ? enemy.hp <= enemy.maxHp / 2 ? '#ed805d' : '#e9a953' : '#9bbe89';
      ctx.fillRect(enemy.x - 2, enemy.y - 24, (enemy.w + 4) * enemy.hp / enemy.maxHp, 3);
    }
  }
}

function drawPlayer(ctx, game, assets, aim, time) {
  const p = game.player;
  const skin = game.skin && game.skin !== 'noa' ? '-' + game.skin : '';
  let image = assets['player-run' + skin];
  let frame = Math.abs(p.vx) > 20 ? Math.floor(p.stride) % 10 : 3;
  if (!p.grounded && (p.vy < 0 || p.airTime > .06) && game.phase !== 'menu') {
    image = assets['player-jump' + skin];
    frame = p.vy < 0 ? Math.min(5, 1 + Math.floor((610 + p.vy) / 130))
      : Math.min(10, 6 + Math.floor(p.vy / 150));
  }
  if (p.crouching) { image = assets['player-crouch' + skin]; frame = 0; }
  ctx.fillStyle = '#101b2390';
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2, p.y + p.h - 1, 19, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.dash > 0) {
    ctx.save();
    ctx.globalAlpha = .25;
    for (let i = 1; i <= 3; i++) {
      ctx.drawImage(image, frame * 16, 0, 16, 24, p.x - 13 - p.dashDirection * i * 15, p.y + p.h - 72, 48, 72);
    }
    ctx.restore();
  }
  ctx.save();
  if (p.invincible > 0) ctx.globalAlpha = .8 + Math.sin(time * 8) * .15;
  ctx.translate(Math.round(p.x + p.w / 2), Math.round(p.y + p.h));
  ctx.scale(Math.abs(p.vx) > 35 ? Math.sign(p.vx) : p.facing, 1);
  ctx.shadowColor = '#f3cb8f';
  ctx.shadowBlur = 4;
  ctx.drawImage(image, frame * 16, 0, 16, 24, -24, -72, 48, 72);
  ctx.restore();
  if (game.phase === 'menu') return;
  if (game.carried > 0) ctx.drawImage(assets.cell, p.x - p.facing * 8, p.y + 15, 8, 12);
  const origin = { x: p.x + p.w / 2, y: p.y + p.h * 0.42 };
  const angle = Math.atan2(aim.y - origin.y, aim.x - origin.x);
  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.rotate(angle);
  drawWeapon(ctx, weaponStats(game.inventory));
  ctx.restore();
}

function drawWeapon(ctx, stats) {
  ctx.fillStyle = '#1c3035'; ctx.fillRect(1, -4, stats.id === 'revolver' ? 21 : 30, 8);
  ctx.fillStyle = stats.color; ctx.fillRect(4, -4, 12, 4);
  if (stats.id === 'scatter') { ctx.fillStyle = '#aeb3a0'; ctx.fillRect(15, -5, 20, 3); ctx.fillRect(15, 1, 20, 3); }
  if (stats.id === 'carbine') { ctx.fillStyle = '#6ab7bc'; ctx.fillRect(8, 3, 7, 8); ctx.fillRect(22, -2, 13, 3); }
  if (stats.id === 'arc') {
    ctx.fillStyle = '#7b9cac'; ctx.fillRect(12, -7, 17, 14);
    ctx.fillStyle = stats.color; ctx.fillRect(16, -5, 4, 10); ctx.fillRect(25, -5, 4, 10);
    ctx.fillRect(30, -8, 7, 3); ctx.fillRect(30, 5, 7, 3);
  }
  if (stats.tier === 3) { ctx.fillStyle = '#e8e5ad'; ctx.fillRect(15, -7, 9, 2); }
}
export function drawWeaponIcon(canvas, stats) {
  const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save(); ctx.translate(12, 19); ctx.scale(3, 2); drawWeapon(ctx, stats); ctx.restore();
}

function glow(ctx, x, y, radius, color) {
  const light = ctx.createRadialGradient(x, y, 1, x, y, radius);
  light.addColorStop(0, color);
  light.addColorStop(1, '#8fc7ce00');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function drawMagazine(canvas, assets, player, shot, time, stats) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, 72, 72);
  if (stats.id !== 'revolver') {
    const count = player.reload > 0 ? Math.floor((1 - player.reload / player.reloadDuration) * stats.magazine) : player.ammo;
    for (let i = 0; i < stats.magazine; i++) {
      ctx.fillStyle = i < count ? stats.color : '#25434a'; ctx.fillRect(9 + i % 4 * 15, 8 + Math.floor(i / 4) * 21, 10, 16);
    }
    return;
  }
  const age = shot ? time - shot.time : 1;
  const firing = shot?.weapon === stats.id && age >= 0 && age < 0.15;
  const image = firing ? assets['magazine-shot-' + (4 - shot.ammo)] : assets['magazine-reload'];
  const frame = firing ? Math.min(4, Math.floor(age / .03))
    : player.reload > 0 ? Math.min(10, Math.floor((1 - player.reload / player.reloadDuration) * 11))
    : [0, 1, 4, 7, 10][player.ammo];
  ctx.drawImage(image, frame * 24, 0, 24, 24, 0, 0, 72, 72);
}

function drawEffects(ctx, effects) {
  for (const effect of effects) {
    ctx.globalAlpha = Math.max(0, 1 - effect.age / effect.life);
    if (effect.type === 'arc') {
      ctx.strokeStyle = '#b7d8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(effect.x, effect.y);
      for (let i = 1; i < 6; i++) ctx.lineTo(effect.x + (effect.toX - effect.x) * i / 6,
        effect.y + (effect.toY - effect.y) * i / 6 + (i % 2 ? 5 : -5));
      ctx.lineTo(effect.toX, effect.toY); ctx.stroke();
      continue;
    }
    ctx.fillStyle = effect.color;
    ctx.fillRect(Math.round(effect.x), Math.round(effect.y), effect.size, effect.size);
  }
  ctx.globalAlpha = 1;
}

function drawMachinery(ctx, game, assets, time) {
  for (const lift of game.lifts) {
    const powered = game.stations[lift.poweredBy].active;
    ctx.fillStyle = '#203b46';
    for (const x of [lift.x + 8, lift.x + lift.w - 12]) {
      ctx.fillRect(x, lift.top - 20, 4, lift.bottom - lift.top + 32);
      ctx.fillRect(x - 3, lift.top - 20, 10, 8);
    }
    ctx.strokeStyle = '#8a9a89';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lift.x + lift.w / 2, lift.top - 15);
    ctx.lineTo(lift.x + lift.w / 2, lift.y);
    ctx.stroke();
    ctx.drawImage(assets.lift, lift.x, lift.y, lift.w, 20);
    ctx.fillStyle = powered ? '#b1e2b6' : '#d3a065';
    ctx.font = '8px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText(powered ? '↑ AUFZUG ↓' : 'STROM FEHLT', lift.x + lift.w / 2, lift.bottom + 32);
    if (powered) glow(ctx, lift.x + lift.w / 2, lift.y + 8, 45, '#c3c78b30');
  }
  for (const vent of game.hazards) {
    const bottom = vent.y + vent.h;
    ctx.drawImage(assets.vent, vent.x - 8, bottom - 8, vent.w + 16, 24);
    if (vent.state === 0) continue;
    glow(ctx, vent.x + vent.w / 2, bottom, 60, '#f3ad5155');
    ctx.fillStyle = '#ebba68';
    ctx.fillRect(vent.x - 8, bottom - 14, 8, 6);
    ctx.fillRect(vent.x + vent.w, bottom - 14, 8, 6);
    if (vent.state === 1) {
      ctx.font = '12px Courier New';
      ctx.fillText('!', vent.x + vent.w / 2, bottom - 22);
    } else {
      for (let i = 0; i < 16; i++) {
        const rise = (time * 120 + i * 13) % vent.h;
        const size = 8 + rise * .18;
        ctx.fillStyle = i % 2 ? '#c0d3ce99' : '#e4d8b977';
        ctx.fillRect(vent.x + (i * 17 % vent.w) - 4, bottom - rise - 8, size, 8);
      }
    }
  }
}

function drawRadiation(ctx, game, assets, time) {
  for (const zone of game.radiation) {
    if (zone.tide) continue;
    const floor = zone.y + zone.h;
    const active = radiationActive(game, zone);
    ctx.drawImage(assets['radiation-sign'], zone.x - 24, floor - 68, 32, 64);
    ctx.fillStyle = active ? '#caa258' : '#799c89';
    for (let x = zone.x; x < zone.x + zone.w; x += 16) ctx.fillRect(x, floor - 4, 8, 4);
    if (!active) continue;
    const haze = ctx.createLinearGradient(0, zone.y, 0, floor);
    haze.addColorStop(0, '#c6a86b08'); haze.addColorStop(1, '#c6a86b40');
    ctx.fillStyle = haze; ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    ctx.fillStyle = '#d5b57288';
    for (let i = 0; i < 35; i++) {
      const x = zone.x + (i * 37 + time * 13) % zone.w;
      const y = floor - (i * 53 + time * 19) % zone.h;
      ctx.fillRect(Math.floor(x), Math.floor(y), 2, 2);
    }
  }
}

function drawAtmosphere(ctx, game, camera, time) {
  if (game.level.theme === 'archive') {
    glow(ctx, 2540 - camera.x, 285 - camera.y, 230, '#dc713d' +
      Math.round(28 + Math.sin(time * 2) * 9).toString(16).padStart(2, '0'));
    for (const x of [310, 1410, 2680]) {
      glow(ctx, x - camera.x, 290 - camera.y, 180, '#72bdb222');
      ctx.strokeStyle = '#96c6b45c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 80; i++) {
        const y = 320 + Math.sin(i * .24 + time * 3) * Math.sin(i * .09 + time) * 14;
        if (i === 0) ctx.moveTo(x + i * 2 - camera.x, y - camera.y);
        else ctx.lineTo(x + i * 2 - camera.x, y - camera.y);
      }
      ctx.stroke();
    }
  } else if (game.level.theme === 'coast') {
    for (let band = 0; band < 4; band++) {
      ctx.strokeStyle = ['#ac8a6930', '#6c63583a', '#c3997220', '#81736122'][band];
      ctx.lineWidth = 28;
      ctx.beginPath();
      for (let x = 0; x <= VIEW_WIDTH; x += 8) {
        const y = 280 + band * 24 + Math.sin(x / 150 + time * .12 + band) * 55 - camera.y;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const y = 530 + i * 17 - camera.y;
      ctx.fillStyle = i % 2 ? '#99b3ae28' : '#a8bdad16';
      const x = ((time * 12 + i * 97 - camera.x * .2) % 880 + 880) % 880 - 80;
      ctx.fillRect(x, y, 80 + i * 2, 2);
    }
  }
}

function drawObjective(ctx, game, camera) {
  const target = navigationObjective(game);
  const tx = target.x - camera.x, ty = target.y - camera.y;
  if (tx >= 25 && tx <= VIEW_WIDTH - 25 && ty >= 25 && ty <= VIEW_HEIGHT - 25) return;
  const x = Math.max(26, Math.min(VIEW_WIDTH - 26, tx));
  const y = Math.max(125, Math.min(VIEW_HEIGHT - 44, ty));
  const angle = Math.atan2(ty - VIEW_HEIGHT / 2, tx - VIEW_WIDTH / 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#10232de8'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.rotate(angle);
  ctx.fillStyle = '#ecca86';
  ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -5); ctx.lineTo(-1, 0); ctx.lineTo(-4, 5); ctx.fill();
  ctx.restore();
  ctx.font = '8px Courier New'; ctx.textAlign = 'center'; ctx.fillStyle = '#f1d9a7';
  const inset = ctx.measureText(target.label).width / 2 + 5;
  ctx.fillText(target.label, Math.max(inset, Math.min(VIEW_WIDTH - inset, x)) - x, 25);
  ctx.restore();
  return { x, y };
}

export function render(canvas, game, assets, camera, aim, effects, time, reducedMotion = false) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / VIEW_WIDTH, 0, 0, canvas.height / VIEW_HEIGHT, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = '#243d48';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.level.theme) {
    ctx.drawImage(assets[game.endless ? arenaForWave(game.endless.wave, game.level).background : game.level.theme + '-back'], -Math.round(camera.x), -Math.round(camera.y));
    drawAtmosphere(ctx, game, camera, time);
    drawNightwatchHorizon(ctx, game, camera, reducedMotion ? 0 : time, reducedMotion);
  } else {
    ctx.drawImage(assets.sky, -Math.round(camera.x * 0.22), -camera.y * .3);
    if (game.level.chapter === 1) ctx.drawImage(assets.ruins, -Math.round(camera.x * 0.45), -camera.y * .5);
    else ctx.drawImage(assets['ruins-2'], -Math.round(camera.x), -Math.round(camera.y));
  }
  ctx.fillStyle = game.level.theme ? '#122a3218' : game.level.chapter === 1 ? '#17374488' : '#16363266';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.save();
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));
  ctx.drawImage(assets[game.level.theme ? game.level.theme + '-front'
    : game.level.chapter === 1 ? 'foreground' : 'foreground-2'], 0, 0);
  ctx.fillStyle = game.level.chapter === 1 ? '#1c354b38' : '#123c3638';
  ctx.fillRect(0, 0, game.level.width, game.level.height);
  for (const platform of game.level.platforms) {
    ctx.drawImage(assets.platform, platform.x, platform.y, platform.w, 80);
  }
  drawArena(ctx, game, reducedMotion ? 0 : time);
  drawBreach(ctx, game, time, reducedMotion);
  drawClues(ctx, game, reducedMotion ? 0 : time);
  drawDevices(ctx, game, assets, reducedMotion ? 0 : time);
  drawBeacon(ctx, game);
  for (const station of game.stations) {
    glow(ctx, station.x, station.floor - 40, 140, station.active ? '#a7e1b344' : '#e9ac5f44');
  }
  drawMachinery(ctx, game, assets, time);
  drawRadiation(ctx, game, assets, time);
  drawStations(ctx, game, assets, time);
  drawItems(ctx, game, assets, time);
  drawDefenses(ctx, game);
  drawOperation(ctx, game, reducedMotion ? 0 : time);
  drawWeather(ctx, game, reducedMotion ? 0 : time);
  drawEnemies(ctx, game, assets, time);
  drawJammerLinks(ctx, game);
  drawPlayer(ctx, game, assets, aim, time);
  for (const bullet of game.bullets) {
    if (bullet.shockwave) {
      ctx.fillStyle = '#eaba84'; ctx.fillRect(bullet.x - 4, bullet.y - 10, 8, 22);
      ctx.strokeStyle = '#f3d49c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bullet.x, bullet.y + 11, 23, Math.PI, 0); ctx.stroke();
      continue;
    }
    ctx.strokeStyle = bullet.acid ? '#a6d080' : bullet.enemy ? '#f4ad60' : bullet.color || '#fff0ba';
    ctx.lineWidth = bullet.blast ? 7 : bullet.acid ? 5 : bullet.enemy ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(bullet.x, bullet.y);
    ctx.lineTo(bullet.x - bullet.vx * 0.012, bullet.y - bullet.vy * 0.012);
    ctx.stroke();
  }
  drawEffects(ctx, effects);
  drawPulse(ctx, game);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  shade.addColorStop(0, '#101c1b55');
  shade.addColorStop(0.4, '#101c1b00');
  shade.addColorStop(1, '#070e1040');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.strokeStyle = '#c1d7db35';
  ctx.fillStyle = '#d8dfb16a';
  for (let i = 0; i < 48; i++) {
    const x = ((i * 173 - camera.x * .3 - time * (game.level.chapter === 1 ? 35 : 5)) % VIEW_WIDTH + VIEW_WIDTH) % VIEW_WIDTH;
    const y = (i * 79 + time * (game.level.chapter === 1 ? 220 : 10)) % VIEW_HEIGHT;
    if (game.level.chapter === 1) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 9); ctx.stroke();
    } else ctx.fillRect(x, y, 1, 1);
  }
  const vignette = ctx.createRadialGradient(VIEW_WIDTH / 2, VIEW_HEIGHT / 2, 160, VIEW_WIDTH / 2, VIEW_HEIGHT / 2, 490);
  vignette.addColorStop(0, '#08182000');
  vignette.addColorStop(1, '#08182099');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (game.phase === 'playing') {
    const objectiveArrow = drawObjective(ctx, game, camera);
    drawOperationArrow(ctx, game, camera, objectiveArrow);
    const x = Math.round(aim.x - camera.x);
    const y = Math.round(aim.y - camera.y);
    ctx.strokeStyle = '#eee9c8cc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 9, y); ctx.lineTo(x - 3, y);
    ctx.moveTo(x + 3, y); ctx.lineTo(x + 9, y);
    ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 3);
    ctx.moveTo(x, y + 3); ctx.lineTo(x, y + 9);
    ctx.stroke();
  }
}
