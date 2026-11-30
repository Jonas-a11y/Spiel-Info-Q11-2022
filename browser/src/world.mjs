import { nearbyDevice, useDevice, rebuildTerrain } from './interactions.mjs';
import { createInventory, maxHealth, weaponStats, reloadWeapon } from './arsenal.mjs';
import { updateEndless } from './endless.mjs';
import { buildSites, activeWalls, damageWall, updateDefenses, repairInField, markTarget } from './defenses.mjs';
import { research, overdriveMultiplier } from './nightwatch-upgrades.mjs';
import { updateOperation } from './nightwatch-ops.mjs';
import { transmit, updateRadio } from './story.mjs';
import { flyingEnemy, supportEnemy, updateSupport } from './support-enemies.mjs';
import { updateSapper } from './sapper.mjs';
import { updateWarden, isSiegeBoss } from './siege-boss.mjs';
import { updateConditions } from './nightwatch-conditions.mjs';
import { segmentRect, hitEnemy } from './combat.mjs';

const GRAVITY = 1450;
const JUMP_SPEED = 610;
const STAND_HEIGHT = 56;
const CROUCH_HEIGHT = 30;

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x
  && a.y < b.y + b.h && a.y + a.h > b.y;
const approach = (value, target, amount) => value < target
  ? Math.min(value + amount, target) : Math.max(value - amount, target);

function playerAt(position) {
  return { ...position, w: 22, h: STAND_HEIGHT, vx: 0, vy: 0, facing: 1,
    grounded: false, crouching: false, health: 7, invincible: 0,
    ammo: 4, reload: 0, cooldown: 0, coyote: 0, jumpBuffer: 0,
    dash: 0, dashCooldown: 0, dashDirection: 1, drop: 0, contamination: 0, stride: 3, airTime: 0, reloadDuration: 1.2 };
}

function enemyAt(enemy, index) {
  const h = enemy.boss ? 72 : flyingEnemy(enemy) ? 26 : 54;
  return { damage: 1, ...enemy, y: enemy.floor - h, w: isSiegeBoss(enemy) ? 80 : enemy.boss ? 60 : ['soldier', 'shield', 'runner'].includes(enemy.kind) ? 24 : 42, h,
    maxHp: enemy.hp, cooldown: 1.2 + index * 0.15, warning: 0, aim: null,
    facing: -1, hit: 0, exposed: 0, homeX: enemy.x, slow: 0, slowOffset: 0, stun: 0 };
}

export function createGame(level, inventory) {
  const lifts = (level.lifts || []).map(lift => ({ ...lift, oneWay: true }));
  const game = {
    level, phase: 'playing', time: 0, deaths: 0, collected: 0,
    inventory: createInventory(inventory),
    endless: level.mode === 'endless' ? { wave: 0, cleared: 0, nextContract: 'steady', spawned: 0, total: 0, rescued: 0, cores: 0, pulseCharges: 0, pulseCooldown: 0,
      research: Object.fromEntries(research.map(item => [item.id, 0])) } : null,
    defenses: level.mode === 'endless' ? (level.buildSites || buildSites).map(site => ({ ...site, y: site.floor - 52, w: 26, h: 52, tier: 0, core: 0, hp: 0, cooldown: 0, hit: 0, angle: 0 })) : [],
    devices: (level.devices || []).map(device => ({ ...device, active: false, progress: 0 })),
    player: playerAt(level.spawn), checkpoint: { ...level.spawn },
    stations: level.stations.map(station => ({ ...station, active: false, started: false, progress: 0, waves: 0, bearing: -.8, locked: false, originX: station.x })),
    enemies: level.enemies.map(enemyAt),
    coins: level.coins.map(([x, y]) => ({ x, y, collected: false })),
    medkits: level.medkits.map(([x, y]) => ({ x, y, collected: false })),
    cells: (level.cells || []).map(([x, y]) => ({ x, y, collected: false })), carried: 0,
    lifts,
    hazards: (level.hazards || []).map(hazard => ({ ...hazard, state: 0 })),
    radiation: level.radiation || [],
    breach: null, clues: (level.clues || []).map(clue => ({ ...clue, found: false })),
    bullets: [], events: [], notice: null, radioIndex: 0, radio: null, radioQueue: [], journal: [],
  };
  Object.assign(game.player, { health: maxHealth(game.inventory), shield: game.inventory.armor, ammo: weaponStats(game.inventory).magazine });
  rebuildTerrain(game);
  return game;
}

function notify(game, text) {
  game.notice = { text, until: game.time + 4 };
}

export function respawn(game) {
  game.player = { ...playerAt(game.checkpoint), health: maxHealth(game.inventory), shield: game.inventory.armor, ammo: weaponStats(game.inventory).magazine };
  game.player.invincible = 1.5;
  game.bullets = [];
  for (const enemy of game.enemies) {
    enemy.warning = 0;
    enemy.cooldown = 1.5;
  }
  game.phase = 'playing';
  notify(game, 'Zurück am Kontrollpunkt. Die reaktivierten Stationen bleiben verbunden.');
}

function movePlayer(player, terrain, dt) {
  const dx = player.vx * dt;
  const next = { ...player, x: player.x + dx };
  if (player.grounded) {
    const steps = terrain.filter(rect => overlaps(next, rect)
      && player.y + player.h >= rect.y && player.y + player.h - rect.y <= 6);
    if (steps.length) {
      const stepped = { ...next, y: Math.min(...steps.map(rect => rect.y)) - player.h };
      if (!terrain.some(rect => !rect.oneWay && overlaps(stepped, rect))) next.y = stepped.y;
    }
  }
  const walls = terrain.filter(rect => !rect.oneWay && overlaps(next, rect));
  if (walls.length) {
    next.x = dx > 0 ? Math.min(...walls.map(rect => rect.x)) - player.w
      : Math.max(...walls.map(rect => rect.x + rect.w));
    player.vx = 0;
  }
  player.x = next.x;
  player.y = next.y;
  const oldBottom = player.y + player.h;
  next.y = player.y + player.vy * dt;
  const floors = terrain.filter(rect => overlaps(next, rect)
    && (!rect.oneWay || (player.drop === 0 && player.vy >= 0 && oldBottom <= rect.y + 1)));
  player.grounded = false;
  if (floors.length) {
    if (player.vy >= 0) {
      next.y = Math.min(...floors.map(rect => rect.y)) - player.h;
      player.grounded = true;
    } else {
      next.y = Math.max(...floors.map(rect => rect.y + rect.h));
    }
    player.vy = 0;
  }
  player.y = next.y;
}

function updatePlayer(game, input, dt) {
  const p = game.player;
  p.invincible = Math.max(0, p.invincible - dt);
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.dash = Math.max(0, p.dash - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.drop = Math.max(0, p.drop - dt);
  if (p.reload > 0) {
    const before = p.reload;
    p.reload = Math.max(0, p.reload - dt);
    if (Math.ceil(before / (p.reloadDuration / 4)) !== Math.ceil(p.reload / (p.reloadDuration / 4))) game.events.push({ type: 'reload-tick' });
    if (p.reload === 0) {
      p.ammo = weaponStats(game.inventory).magazine;
      game.events.push({ type: 'loaded' });
    }
  }
  const feet = p.y + p.h;
  if (input.dropPressed && p.grounded && game.terrain.some(rect => rect.oneWay
    && Math.abs(rect.y - feet) < 2 && rect.x < p.x + p.w && rect.x + rect.w > p.x)) {
    p.drop = .2;
    p.grounded = false;
    p.y += 2;
    p.vy = 80;
    p.coyote = 0;
  }
  if (input.crouch && p.grounded) {
    p.h = CROUCH_HEIGHT;
    p.y = feet - p.h;
    p.crouching = true;
  } else if (p.crouching) {
    const standing = { ...p, y: feet - STAND_HEIGHT, h: STAND_HEIGHT };
    if (!game.terrain.some(rect => !rect.oneWay && overlaps(standing, rect))) {
      p.h = STAND_HEIGHT;
      p.y = standing.y;
      p.crouching = false;
    }
  }
  p.coyote = p.grounded ? 0.1 : Math.max(0, p.coyote - dt);
  p.jumpBuffer = input.jumpPressed ? 0.12 : Math.max(0, p.jumpBuffer - dt);
  if (p.coyote > 0 && p.jumpBuffer > 0 && !p.crouching) {
    p.vy = -JUMP_SPEED;
    p.grounded = false;
    p.coyote = 0;
    p.jumpBuffer = 0;
    game.events.push({ type: 'jump' });
  }
  if (!input.jumpHeld && p.vy < -220) p.vy = -220;
  const axis = input.axis || 0;
  if (axis) p.facing = Math.sign(axis);
  if (input.dashPressed && p.dashCooldown === 0 && !p.crouching) {
    p.dash = 0.14;
    p.dashCooldown = 1.1;
    p.dashDirection = axis ? Math.sign(axis) : p.facing;
    p.invincible = Math.max(p.invincible, 0.16);
    game.events.push({ type: 'dash', x: p.x + p.w / 2, y: feet - 20 });
  }
  p.vx = p.dash > 0 ? p.dashDirection * 620
    : approach(p.vx, axis * (p.crouching ? 90 : 215), (axis ? 1800 : 2400) * dt);
  p.vy = Math.min(900, p.vy + GRAVITY * dt);
  const landingSpeed = p.vy;
  const wasGrounded = p.grounded;
  const oldX = p.x;
  movePlayer(p, game.endless ? [...game.terrain, ...activeWalls(game)] : game.terrain, dt);
  p.x = Math.max(0, Math.min(game.level.width - p.w, p.x));
  p.airTime = p.grounded ? 0 : p.airTime + dt;
  if (p.grounded) p.stride += Math.abs(p.x - oldX) / 22;
  if (!wasGrounded && p.grounded && landingSpeed > 250) {
    game.events.push({ type: 'land', x: p.x + p.w / 2, y: p.y + p.h });
  }
  if (p.y > game.level.height + 100) damage(game, p.health, 'Absturz');
  if (input.reloadPressed && p.ammo < weaponStats(game.inventory).magazine && p.reload === 0) reloadWeapon(game);
  if (input.shootHeld && input.aim) firePlayer(game, input.aim);
  useDevice(game, input, dt);
  if (input.interactPressed && game.phase === 'playing' && !nearbyDevice(game)) interact(game);
}

function direction(from, to, facing = 1) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  return length < 0.001 ? { x: facing, y: 0 } : { x: dx / length, y: dy / length };
}

function firePlayer(game, aim) {
  const p = game.player;
  if (p.cooldown > 0 || p.reload > 0 || p.ammo === 0) return;
  const from = { x: p.x + p.w / 2, y: p.y + p.h * 0.42 };
  const d = direction(from, aim, p.facing);
  p.facing = d.x < 0 ? -1 : 1;
  const stats = weaponStats(game.inventory);
  const angle = Math.atan2(d.y, d.x);
  for (let i = 0; i < stats.pellets; i++) {
    const spread = (i - (stats.pellets - 1) / 2) * .085;
    game.bullets.push({ ...from, vx: Math.cos(angle + spread) * stats.speed, vy: Math.sin(angle + spread) * stats.speed,
      enemy: false, life: stats.life, damage: stats.damage * overdriveMultiplier(game), pierce: stats.pierce, chain: stats.chain, hit: [], color: stats.color });
  }
  p.ammo -= 1;
  p.cooldown = stats.interval;
  p.vx -= d.x * 35;
  if (p.ammo === 0) reloadWeapon(game);
  game.events.push({ type: 'shot', weapon: stats.id, ...from, dx: d.x, dy: d.y, ammo: p.ammo });
}

export function enemySpread(enemy) {
  if (enemy.kind === 'scout') return [-.08, .08];
  if (enemy.kind === 'hunter') return [-.16, 0, .16];
  return enemy.boss && enemy.hp <= enemy.maxHp / 2 ? [-0.2, 0, 0.2] : [0];
}

function updateEnemies(game, dt) {
  const p = game.player;
  for (const enemy of game.enemies) {
    if (enemy.hp <= 0 || game.time < enemy.spawnAt) continue;
    enemy.hit = Math.max(0, enemy.hit - dt);
    enemy.exposed = Math.max(0, enemy.exposed - dt);
    enemy.slow = Math.max(0, enemy.slow - dt);
    if (enemy.stun > 0) { enemy.stun = Math.max(0, enemy.stun - dt); enemy.slowOffset += dt; continue; }
    const pace = enemy.slow > 0 ? .55 : 1;
    const attackPace = pace * (game.endless?.overload ? 1.35 : 1);
    if (enemy.kind === 'sapper') { updateSapper(game, enemy, dt, pace, damage); continue; }
    if (enemy.kind === 'runner') { updateRunner(game, enemy, dt * pace); continue; }
    if (enemy.kind === 'shield' && enemy.warning === 0) {
      enemy.facing = p.x < enemy.x ? -1 : 1;
      if (game.endless && Math.abs(p.x - enemy.x) > 170) {
        const next = { ...enemy, x: enemy.x + enemy.facing * 38 * dt * pace };
        const foot = next.x + (enemy.facing > 0 ? enemy.w : 0);
        if (game.terrain.some(rect => rect.x <= foot && rect.x + rect.w >= foot && Math.abs(rect.y - enemy.floor) < 6)
          && !activeWalls(game).some(wall => overlaps(next, wall))) enemy.x = next.x;
      }
    }
    if (enemy.kind === 'soldier' && enemy.warning === 0) {
      const nextX = enemy.x + enemy.facing * (enemy.speed || 38) * dt * pace;
      const ahead = { ...enemy, x: nextX };
      const footX = nextX + (enemy.facing > 0 ? enemy.w : 0);
      const floor = game.level.terrain.some(rect => rect.x <= footX && rect.x + rect.w >= footX
        && Math.abs(rect.y - enemy.floor) < 7);
      if (nextX < enemy.patrol[0] || nextX > enemy.patrol[1] || !floor
        || activeWalls(game).some(wall => overlaps(ahead, wall))
        || game.level.terrain.some(rect => !rect.oneWay && overlaps(ahead, rect))) enemy.facing *= -1;
      else enemy.x = nextX;
    }
    if (enemy.kind === 'hunter') {
      enemy.slowOffset += dt * (1 - pace);
      if (!enemy.warning) {
        const targetX = Math.max(40, Math.min(game.level.width - enemy.w - 40, p.x + Math.sin((game.time - enemy.slowOffset) * .65 + enemy.homeX) * 180));
        enemy.x = approach(enemy.x, targetX, (enemy.speed + 35) * dt * pace);
        enemy.y = approach(enemy.y, Math.max(180, Math.min(340, p.y - 110)), 65 * dt * pace);
        enemy.floor = enemy.y + enemy.h;
      }
    } else if (flyingEnemy(enemy)) {
      enemy.slowOffset += dt * (1 - pace);
      enemy.x = enemy.homeX + Math.sin((game.time - enemy.slowOffset) * .9 + enemy.homeX) * (enemy.kind === 'scout' ? 65 : 45);
      enemy.y = enemy.floor - enemy.h + Math.sin((game.time - enemy.slowOffset) * 1.3) * 6;
    }
    if (supportEnemy(enemy)) { updateSupport(game, enemy, dt, pace, attackPace); continue; }
    if (isSiegeBoss(enemy)) { updateWarden(game, enemy, dt, pace, attackPace); continue; }
    enemy.cooldown -= dt * attackPace;
    const origin = { x: enemy.x + enemy.w / 2, y: enemy.y + 18 };
    const target = { x: p.x + p.w / 2, y: p.y + p.h / 2 };
    if (enemy.warning > 0) {
      enemy.warning = Math.max(0, enemy.warning - dt * pace);
      if (enemy.warning === 0) {
        const d = direction(origin, enemy.aim);
        const lobbed = enemy.kind === 'spitter' || enemy.kind === 'mortar';
        const spread = enemySpread(enemy);
        for (const offset of spread) {
          const angle = Math.atan2(d.y, d.x) + offset;
          const speed = (enemy.boss ? 310 : 260) + (enemy.elite ? 35 : 0);
          const flight = Math.max(.5, Math.abs(enemy.aim.x - origin.x) / 250);
          game.bullets.push({ ...origin, vx: lobbed ? (enemy.aim.x + offset * 250 - origin.x) / flight : Math.cos(angle) * speed,
            vy: lobbed ? (enemy.aim.y - origin.y - 210 * flight * flight) / flight : Math.sin(angle) * speed,
            gravity: lobbed ? 420 : 0, acid: enemy.kind === 'spitter', blast: enemy.kind === 'mortar' ? 65 : 0, damage: enemy.damage, enemy: true, life: 4 });
        }
        enemy.cooldown = enemy.boss && spread.length > 1 ? 1.2 : enemy.interval;
        enemy.exposed = .9;
        game.events.push({ type: 'enemy-shot', ...origin });
      }
    } else if (enemy.cooldown <= 0 && Math.hypot(target.x - origin.x, target.y - origin.y) < 600
      && (['spitter', 'mortar'].includes(enemy.kind) || !game.terrain.some(rect => segmentRect(origin, target, rect) !== null))) {
      enemy.aim = target;
      enemy.warning = enemy.kind === 'mortar' ? 1.25 : enemy.kind === 'spitter' ? 1 : ['scout', 'shield', 'hunter'].includes(enemy.kind) ? .95 : enemy.boss ? 0.8 : 0.65;
    }
  }
}

function updateRunner(game, enemy, dt) {
  enemy.cooldown -= dt * (game.endless?.overload ? 1.35 : 1);
  enemy.bashCooldown = Math.max(0, (enemy.bashCooldown || 0) - dt);
  const dx = game.player.x - enemy.x;
  const close = (game.endless || Math.abs(dx) < 600) && Math.abs(game.player.y + game.player.h - enemy.floor) < 90;
  if (!close && !enemy.lunge) return;
  if (enemy.warning > 0) {
    enemy.warning = Math.max(0, enemy.warning - dt);
    if (enemy.warning === 0) { enemy.lunge = .32; enemy.cooldown = enemy.interval; }
    return;
  }
  if (!enemy.lunge) enemy.facing = dx < 0 ? -1 : 1;
  if (Math.abs(dx) < 125 && enemy.cooldown <= 0 && !enemy.lunge) {
    enemy.warning = .5; enemy.aim = { x: game.player.x, y: game.player.y + 28 }; return;
  }
  const speed = (enemy.lunge ? 330 : 85) * (enemy.pace || 1);
  const next = { ...enemy, x: enemy.x + enemy.facing * speed * dt };
  const wall = activeWalls(game).find(wall => overlaps(next, wall));
  if (wall) {
    if (!enemy.bashCooldown) { damageWall(game, wall, 2 * (enemy.damage)); enemy.bashCooldown = 1; }
    enemy.lunge = 0;
    return;
  }
  const foot = next.x + (enemy.facing > 0 ? enemy.w : 0);
  if (game.terrain.some(r => r.x <= foot && r.x + r.w >= foot && Math.abs(r.y - enemy.floor) < 6)
    && !game.terrain.some(r => !r.oneWay && overlaps(next, r))) enemy.x = next.x;
  if (enemy.lunge && overlaps(enemy, game.player)) damage(game, enemy.damage, 'Läufer-Ansturm');
  enemy.lunge = Math.max(0, (enemy.lunge || 0) - dt);
}

function damage(game, amount, source = 'Feindlicher Treffer') {
  const p = game.player;
  if (p.invincible > 0 || game.phase !== 'playing') return;
  const absorbed = Math.min(p.shield, amount);
  p.shield -= absorbed;
  p.health = Math.max(0, p.health - (amount - absorbed));
  p.invincible = .65;
  game.events.push({ type: 'hurt', x: p.x + p.w / 2, y: p.y + p.h / 2 });
  if (p.health === 0) {
    if (game.endless) game.endless.deathCause = source;
    game.phase = 'dead';
    game.deaths += 1;
  }
}

function updateBullets(game, dt) {
  const remaining = [];
  for (const bullet of game.bullets) {
    bullet.vy += (bullet.gravity || 0) * dt;
    const next = { x: bullet.x + bullet.vx * dt, y: bullet.y + bullet.vy * dt };
    let impact = null;
    for (const rect of game.terrain) {
      const t = segmentRect(bullet, next, rect);
      if (t !== null && (!impact || t < impact.t)) impact = { t, target: null };
    }
    if (bullet.enemy) for (const wall of activeWalls(game)) {
      const t = segmentRect(bullet, next, wall);
      if (t !== null && (!impact || t < impact.t)) impact = { t, wall };
    }
    const targets = bullet.enemy ? [game.player] : game.enemies.filter(enemy => enemy.hp > 0 && !(game.time < enemy.spawnAt) && !bullet.hit?.includes(enemy));
    for (const target of targets) {
      const t = segmentRect(bullet, next, target);
      if (t !== null && (!impact || t < impact.t)) impact = { t, target };
    }
    if (impact) {
      const x = bullet.x + (next.x - bullet.x) * impact.t;
      const y = bullet.y + (next.y - bullet.y) * impact.t;
      game.events.push({ type: 'impact', x, y, enemy: bullet.enemy });
      if (impact.wall) damageWall(game, impact.wall, (bullet.blast ? 2 : 1) * (bullet.damage || 1));
      if (bullet.blast) {
        game.events.push({ type: 'explosion', x, y });
        if (Math.hypot(game.player.x + game.player.w / 2 - x, game.player.y + game.player.h / 2 - y) < bullet.blast) damage(game, 2 * (bullet.damage || 1), 'Mörsergranate');
      } else if (impact.target) {
        if (bullet.enemy) {
          const exposed = game.player.invincible === 0;
          damage(game, bullet.damage || 1, bullet.shockwave ? 'Bodenwelle' : bullet.acid ? 'Säuregeschoss' : 'Feindliches Projektil');
          if (exposed && bullet.acid) game.player.contamination = Math.min(100, game.player.contamination + 18 * (1 - game.inventory.filter * .15));
        }
        else {
          if (!hitEnemy(game, bullet, impact.target, x, y)) continue;
          if (bullet.pierce > 0) {
            bullet.pierce--; bullet.hit.push(impact.target); Object.assign(bullet, next); remaining.push(bullet);
          }
        }
      }
    } else {
      Object.assign(bullet, next);
      bullet.life -= dt;
      if (bullet.life > 0) remaining.push(bullet);
    }
  }
  game.bullets = remaining;
}

export function nearbyStation(game) {
  const p = game.player;
  return game.stations.find(station => Math.abs(p.x + p.w / 2 - station.x) < 65
    && Math.abs(p.y + p.h - station.floor) < 45);
}

export function exitReady(game) {
  return game.stations.every(station => station.active)
    && game.devices.every(device => !device.required || device.active)
    && game.enemies.every(enemy => !enemy.boss || enemy.hp === 0);
}

export function uplinkInRange(game, station) {
  const p = game.player;
  return Math.abs(p.x + p.w / 2 - station.x) <= 115 && Math.abs(p.y + p.h - station.floor) <= 80;
}

function interact(game) {
  if (game.endless) return;
  const station = nearbyStation(game);
  if (station) {
    if (!station.active) {
      if (station.kind === 'cell' && game.carried === 0) {
        notify(game, 'Für dieses Relais brauchst du eine Energiezelle. Folge dem cyanfarbenen Licht.');
        return;
      }
      if (station.kind === 'beacon') {
        station.started = true;
        station.locked = true;
        return;
      }
      if (['defend', 'repair', 'escort'].includes(station.kind)) {
        if (!station.started) {
          station.started = true;
          notify(game, station.kind === 'escort' ? 'Begleite den Archivwagen. Er wartet außerhalb deiner Reichweite.'
            : station.kind === 'repair' ? 'E halten · Filter wiederherstellen.' : 'Uplink gestartet. Bleib beim Terminal und verteidige die Verbindung.');
        }
        return;
      }
      if (station.kind === 'cell') game.carried -= 1;
      activateStation(game, station);
    } else if (game.player.contamination > 0) {
      game.player.contamination = 0;
      game.events.push({ type: 'heal' });
      notify(game, 'Anzug gereinigt. Kontamination entfernt.');
    } else notify(game, station.name + ' ist bereits verbunden.');
  } else if (Math.abs(game.player.x - game.level.exit.x) < 75
    && Math.abs(game.player.y + game.player.h - game.level.exit.floor) < 50) {
    if (exitReady(game)) {
      game.phase = 'complete';
      game.events.push({ type: 'complete' });
    } else notify(game, game.stations.some(item => !item.active)
      ? 'Verbinde zuerst alle Signalstationen.' : game.devices.some(device => device.required && !device.active)
        ? 'Öffne zuerst den markierten Versorgungsweg.' : 'Schalte zuerst den Wächter aus.');
  }
}

function activateStation(game, station) {
  station.active = true;
  game.checkpoint = { x: station.x - game.player.w / 2, y: station.floor - STAND_HEIGHT };
  Object.assign(game.player, { health: maxHealth(game.inventory), shield: game.inventory.armor, invincible: 1.5, ammo: weaponStats(game.inventory).magazine, reload: 0, contamination: 0 });
  game.events.push({ type: 'station', x: station.x, y: station.floor - 35 });
  notify(game, station.name + ' verbunden. Kontrollpunkt gespeichert.');
  if (station.message) transmit(game, station.speaker || 'ECHO', station.message);
}

function updateMissions(game, input, dt) {
  for (const station of game.stations) {
    if (!station.started || station.active) continue;
    if (station.kind === 'beacon') {
      if (!input.interactHeld || !uplinkInRange(game, station)) station.locked = false;
      if (!station.locked) station.bearing = Math.sin(game.time * .85) * .8;
      const aligned = Math.abs(station.bearing - station.targetBearing) < .12;
      station.progress = station.locked && aligned ? Math.min(station.duration, station.progress + dt) : 0;
      if (station.progress === station.duration) activateStation(game, station);
      continue;
    }
    if (station.kind === 'escort') {
      if (Math.abs(game.player.x - station.x) < 180 && Math.abs(game.player.y + game.player.h - station.floor) < 150) {
        station.x = Math.min(station.endX, station.x + 80 * dt);
        station.progress = (station.x - station.originX) / (station.endX - station.originX);
        if (station.x === station.endX) activateStation(game, station);
      }
      continue;
    }
    if (!uplinkInRange(game, station)) continue;
    if (station.kind === 'repair') {
      if (input.interactHeld) station.progress = Math.min(station.duration, station.progress + dt);
      if (station.progress === station.duration) activateStation(game, station);
      continue;
    }
    station.progress = Math.min(station.duration, station.progress + dt);
    const wave = station.progress >= station.duration / 2 ? 2 : 1;
    if (station.waves < wave) {
      station.waves = wave;
      const spawns = station.droneSpawns || [-1, 1].map(side =>
        ({ x: station.x + side * 160, floor: station.floor - 85 }));
      for (const spawn of spawns) {
        game.enemies.push(enemyAt({ ...spawn, kind: 'drone', hp: 2, interval: 2.2 }, 0));
      }
      game.events.push({ type: 'wave' });
    }
    if (station.progress === station.duration) activateStation(game, station);
  }
  const transmission = game.level.radio?.[game.radioIndex];
  if (transmission && game.player.x >= transmission[0]) {
    transmit(game, transmission[2] || 'ECHO', transmission[1]);
    game.radioIndex += 1;
  }
}

function updateBreach(game) {
  const trigger = game.level.breach;
  if (!trigger) return;
  if (!game.breach) {
    const station = game.stations[trigger.station];
    if (!station.active && (!station.started || station.progress < station.duration - trigger.warning)) return;
    game.breach = { at: game.time, opened: false };
    notify(game, 'HÜLLENBRUCH DROHT · Nach dem Download auf die oberen Wartungsstege!');
  }
  if (!game.breach.opened && game.time - game.breach.at >= trigger.warning) {
    game.breach.opened = true;
    game.events.push({ type: 'breach' });
    notify(game, 'HÜLLENBRUCH · Staub im unteren Gang. Nutze die oberen Wartungsstege!');
  }
}

export function updateLifts(game) {
  const p = game.player;
  for (const lift of game.lifts) {
    if (!game.stations[lift.poweredBy].active) continue;
    const previousY = lift.y;
    const phase = (game.time / lift.period) % 1;
    const travel = phase < .15 ? 0 : phase < .5 ? (phase - .15) / .35
      : phase < .65 ? 1 : (1 - phase) / .35;
    lift.y = lift.bottom + (lift.top - lift.bottom) * travel;
    const riding = p.grounded && p.drop === 0 && Math.abs(p.y + p.h - previousY) < 1
      && p.x + p.w > lift.x && p.x < lift.x + lift.w;
    if (riding) p.y += lift.y - previousY;
  }
}

function hazardState(game, hazard) {
  if (hazard.offWhen !== undefined && game.stations[hazard.offWhen].active) return 0;
  const phase = (game.time + hazard.offset) % hazard.period;
  return phase >= hazard.period - .95 ? 2 : phase >= hazard.period - 1.5 ? 1 : 0;
}

function updateHazards(game) {
  for (const hazard of game.hazards) {
    const state = hazardState(game, hazard);
    if (state === 2 && hazard.state !== 2 && Math.abs(game.player.x - hazard.x) < 650) {
      game.events.push({ type: 'steam', x: hazard.x, y: hazard.y });
    }
    hazard.state = state;
    if (state === 2 && overlaps(game.player, hazard)) damage(game, 1, 'Dampfstoß');
  }
}

export function radiationActive(game, zone) {
  return (!zone.afterBreach || game.breach?.opened)
    && (zone.startsAt === undefined || game.time >= zone.startsAt)
    && (zone.endsAt === undefined || game.time < zone.endsAt)
    && (zone.offWhen === undefined || !game.stations[zone.offWhen].active);
}

function updateRadiation(game, dt) {
  const p = game.player;
  const rate = game.radiation.reduce((highest, zone) => overlaps(p, zone)
    && radiationActive(game, zone) ? Math.max(highest, zone.rate) : highest, 0);
  const before = p.contamination;
  p.contamination = Math.min(100, p.contamination + rate * (1 - game.inventory.filter * .15) * dt);
  if (Math.floor(before / 4) !== Math.floor(p.contamination / 4)) game.events.push({ type: 'geiger' });
  if (p.contamination === 100 && p.invincible === 0) {
    damage(game, 1, 'Kritische Kontamination');
    p.contamination = 65;
    notify(game, 'Kontamination kritisch. Verlasse den Staub und erreiche eine Dekon-Station.');
  }
}

function collectItems(game, dt) {
  const p = game.player;
  for (const clue of game.clues) {
    if (!clue.found && Math.abs(p.x + p.w / 2 - clue.x) < 64 && Math.abs(p.y + p.h - clue.floor) < 60) {
      clue.found = true;
      if (clue.kind === 'record') game.inventory.truth = true;
      transmit(game, clue.speaker, clue.message);
      notify(game, clue.name + ' gefunden.');
    }
  }
  for (const cell of game.cells) {
    if (!cell.collected && overlaps(p, { x: cell.x - 12, y: cell.y - 18, w: 24, h: 36 })) {
      cell.collected = true;
      game.carried += 1;
      game.events.push({ type: 'cell', x: cell.x, y: cell.y });
      notify(game, 'Energiezelle aufgenommen. Bring sie zum Relais.');
    }
  }
  for (const coin of game.coins) {
    const dx = p.x + p.w / 2 - coin.x, dy = p.y + p.h / 2 - coin.y;
    const distance = Math.hypot(dx, dy);
    if (!coin.collected && distance > 1 && distance < 25 + game.inventory.magnet * 35) {
      const travel = Math.min(distance, 200 * dt); coin.x += dx / distance * travel; coin.y += dy / distance * travel;
    }
    if (!coin.collected && overlaps(p, { x: coin.x - 12, y: coin.y - 12, w: 24, h: 24 })) {
      coin.collected = true;
      game.collected += 1;
      game.inventory.coins += 1;
      game.events.push({ type: 'coin', x: coin.x, y: coin.y });
    }
  }
  for (const kit of game.medkits) {
    if (!kit.collected && p.health < maxHealth(game.inventory) && overlaps(p, { x: kit.x - 14, y: kit.y - 14, w: 28, h: 28 })) {
      kit.collected = true;
      p.health = Math.min(maxHealth(game.inventory), p.health + 2);
      game.events.push({ type: 'heal', x: kit.x, y: kit.y });
    }
  }
}

export function step(game, input, dt) {
  if (game.phase !== 'playing') return;
  game.time += dt;
  updateLifts(game);
  updatePlayer(game, input, dt);
  if (game.phase !== 'playing') return;
  if (game.endless) { updateOperation(game, input, dt); repairInField(game, input, dt); }
  if (input.markPressed) markTarget(game, input.aim);
  updateEnemies(game, dt);
  updateDefenses(game, dt, segmentRect);
  updateBullets(game, dt);
  updateHazards(game);
  if (game.phase === 'playing' && game.endless) updateConditions(game, dt, damage);
  if (game.phase !== 'playing') return;
  updateRadiation(game, dt);
  if (game.phase === 'playing') { collectItems(game, dt);
    if (game.endless) updateEndless(game, dt, enemyAt);
    else { updateMissions(game, input, dt); updateBreach(game); }
    updateRadio(game);
  }
}
