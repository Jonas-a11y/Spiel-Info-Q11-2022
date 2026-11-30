import { drawArenaProps } from './arena-props.mjs';
const deck = (x, y, w) => ({ x, y, w, h: 12, oneWay: true });
const roof = (x, y, w) => ({ x, y, w, h: 16 });
export const arenas = [
  { id: 'quay', name: 'Nordkai', background: 'night-back', music: 'night-quay', color: '#b5c29b', additions: [],
    description: 'Offene Schusslinien und drei Funkplattformen. Die beiden Zugänge bleiben übersichtlich.',
    arrival: 'Wir beginnen am Nordkai. Hier kamen die ersten Boote an. Halte die Wege zwischen den drei Sendern frei.' },
  { id: 'dock', name: 'Trockendock', background: 'night-dock-back', music: 'night-dock', color: '#d0ac77',
    additions: [roof(420, 486, 100), roof(600, 486, 100), deck(105, 400, 100), deck(915, 400, 100)],
    description: 'Niedrige Wartungsdächer bieten Deckung am Boden. Außenstege öffnen höhere Flanken; Dächer blockieren auch deine Schüsse.',
    arrival: 'Die Nordstern bringt eure Bauten zum Trockendock. Unter den Wartungsdächern findest du Deckung; über die Außenstege kommst du an den Maschinen vorbei. Wir reparieren hier die nächsten Boote.' },
  { id: 'breakwater', name: 'Wellenbrecher', background: 'night-breakwater-back', music: 'night-breakwater', color: '#8fc6c7',
    additions: [roof(405, 454, 95), roof(620, 454, 95), deck(80, 390, 125), deck(915, 390, 125), deck(495, 480, 130)],
    description: 'Hohe Außenstege und ein zusätzlicher Mittelsteg verbinden die Ebenen. Die Deckungen öffnen andere Schusswinkel.',
    arrival: 'Wir verlegen die mobilen Bauten zum Wellenbrecher. Der Mittelsteg führt direkt zum oberen Sender. Draußen arbeiten Menschen an einer sicheren Fahrrinne; unser Licht schützt ihre Rückfahrt.' },
];
export const arenaForWave = (wave, level) => level?.customArena || arenas[Math.floor((Math.max(1, wave) - 1) / 5) % arenas.length];
export const arenaTerrain = (level, wave) => [...level.terrain, ...arenaForWave(wave, level).additions];
export function applyArena(game, wave) { game.terrain = arenaTerrain(game.level, wave); }

export function drawArena(ctx, game, time) {
  if (!game.endless) return;
  const arena = arenaForWave(game.endless.wave, game.level);
  ctx.save();
  if (arena.props) drawArenaProps(ctx, arena.props, time);
  if ((arena.style || arena.id) === 'dock') {
    ctx.fillStyle = '#253e46';
    for (const x of [135, 960]) {
      ctx.strokeStyle = '#556d6870'; ctx.lineWidth = 2;
      const hookX = x + Math.round(Math.sin(time * .12) * 12);
      ctx.beginPath(); ctx.moveTo(x, 202); ctx.lineTo(hookX, 330); ctx.stroke();
      ctx.fillRect(hookX - 8, 329, 16, 8);
      ctx.fillStyle = '#829185'; ctx.fillRect(x + 2, 191, 8, 8); ctx.fillStyle = '#253e46';
    }
  } else if ((arena.style || arena.id) === 'breakwater') {
    for (const x of [50, 1040]) {
      ctx.fillStyle = '#bad1b780'; ctx.fillRect(x + 3, 249, 16, 3);
      ctx.strokeStyle = '#87ad9e2b'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 11, 255); ctx.lineTo(560, 302); ctx.stroke();
    }
  }
  for (const rect of arena.additions) {
    ctx.fillStyle = '#203b44'; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = arena.color; ctx.fillRect(rect.x, rect.y, rect.w, 3);
    ctx.fillStyle = '#647f7880';
    for (let x = rect.x + 5; x < rect.x + rect.w; x += 18) ctx.fillRect(x, rect.y + 6, 8, 3);
    if (!rect.oneWay) {
      ctx.fillStyle = '#304e5366'; ctx.fillRect(rect.x + 5, rect.y + rect.h, 4, 580 - rect.y - rect.h);
      ctx.fillRect(rect.x + rect.w - 9, rect.y + rect.h, 4, 580 - rect.y - rect.h);
    }
  }
  ctx.restore();
}
