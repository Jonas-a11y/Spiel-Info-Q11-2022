import { operationInstruction, operationTarget, pulseStats } from './nightwatch-ops.mjs';
import { towerStats } from './defenses.mjs';
import { conditionStatus } from './nightwatch-conditions.mjs';
import { arenaTerrain } from './nightwatch-arenas.mjs';
import { wardenAttackName, isSiegeBoss, siegeBossName } from './siege-boss.mjs';

export function updateNightwatchHud(game) {
  const state = game.endless, active = !!state && state.wave > 0;
  const jobPanel = document.getElementById('nightwatch-job'), pulse = document.getElementById('pulse-button');
  const bossPanel = document.getElementById('warden-status');
  jobPanel.hidden = !active; pulse.hidden = !active;
  const weather = document.getElementById('weather-status');
  weather.textContent = active ? conditionStatus(game) : '';
  weather.hidden = !weather.textContent;
  const boss = active && game.enemies.find(e => isSiegeBoss(e) && e.hp > 0 && !(game.time < e.spawnAt));
  bossPanel.hidden = !boss;
  const focus = document.getElementById('focus-status');
  focus.hidden = !active;
  focus.textContent = state?.focus ? 'V · GESCHÜTZFOKUS ' + Math.max(0, Math.ceil(state.focus.until - game.time)) + ' s' : 'V / RECHTSKLICK · ZIEL MARKIEREN';
  if (boss) {
    document.getElementById('warden-label').textContent = siegeBossName(boss).toUpperCase() + ' · ' + (boss.exposed > 0 ? 'KERN OFFEN' : 'GEPANZERT');
    const bar = document.getElementById('warden-health'); bar.max = boss.maxHp; bar.value = boss.hp;
    bar.setAttribute('aria-label', 'Lebenspunkte · ' + siegeBossName(boss));
    document.getElementById('warden-attack').textContent = boss.warning > 0 ? wardenAttackName(boss) : boss.exposed > 0 ? 'JETZT FEUERN'
      : state.pulseCharges ? 'EMP öffnet den Kern' : 'Nach dem Angriff öffnet sich der Kern';
    bossPanel.classList.toggle('exposed', boss.exposed > 0);
  }
  if (!active) return;
  const job = state.operation, target = operationTarget(job);
  const dx = target.x - game.player.x, dy = target.y - game.player.y;
  const arrow = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  document.getElementById('job-label').textContent = (job.complete ? '✓ ' : state.plan.rescueRequired ? 'EINSATZZIEL · ' : 'OPTIONAL · ') + job.name;
  document.getElementById('job-progress').textContent = (job.complete ? '' : arrow + ' ') + operationInstruction(job);
  jobPanel.classList.toggle('complete', job.complete);
  const silent = state.plan.contract.id === 'silent';
  pulse.textContent = silent ? 'EMP ABGEGEBEN · DUNKELFUNK' : 'C · EMP ' + state.pulseCharges + '/' + pulseStats(game).charges;
  pulse.disabled = game.phase !== 'playing' || state.pulseCharges === 0 || state.pulseCooldown > 0;
  pulse.title = silent ? 'Dunkelfunk: In dieser Welle steht kein EMP zur Verfügung.' : 'Feindliche Geschosse entfernen, Maschinen stilllegen. Neue Ladungen in der nächsten Welle.';
}

export function drawTacticalMap(canvas, game, selected) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0e242f'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save(); ctx.scale(canvas.width / game.level.width, canvas.height / 640);
  ctx.strokeStyle = '#3d62613d'; ctx.lineWidth = 2;
  for (let x = 0; x < 1120; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 640); ctx.stroke(); }
  for (let y = 0; y < 640; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1120, y); ctx.stroke(); }
  if (selected.kind === 'tower') {
    const radius = towerStats(game, selected).range;
    ctx.fillStyle = '#79be9f12'; ctx.strokeStyle = '#91ccb37a'; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(selected.x + 13, selected.floor - 34, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const rect of arenaTerrain(game.level, game.endless.wave + 1)) { ctx.fillStyle = rect.oneWay ? '#6d9890' : '#345b60'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h); }
  ctx.fillStyle = '#c7b283'; ctx.fillRect(551, 260, 18, 115);
  ctx.fillStyle = '#bfdaa5'; ctx.fillRect(542, 251, 36, 12);
  ctx.fillStyle = '#af8867';
  for (const x of [40, 1050]) { ctx.beginPath(); ctx.moveTo(x, 538); ctx.lineTo(x + (x < 500 ? 26 : -26), 548); ctx.lineTo(x, 558); ctx.fill(); }
  ctx.restore();
}
