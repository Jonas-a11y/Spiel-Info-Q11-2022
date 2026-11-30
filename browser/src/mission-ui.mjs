import { currentObjective, navigationPoints, navigationObjective } from './guidance.mjs';

let mapObserver;
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
};

export function renderMission(game) {
  mapObserver?.disconnect();
  const panel = document.getElementById('mission-plan');
  panel.hidden = !!game.endless || game.phase !== 'paused';
  if (panel.hidden) return;
  const points = navigationPoints(game), objective = currentObjective(game), target = navigationObjective(game);
  const heading = node('div', '', 'mission-plan-heading');
  heading.append(node('span', 'NOAS EMPFÄNGER / KAPITEL 0' + game.level.chapter, 'micro-label'),
    node('h3', objective.text), node('p', game.level.story.mission));
  const map = node('canvas');
  map.setAttribute('role', 'img');
  map.setAttribute('aria-label', 'Lageplan von ' + game.level.title + '. Dein Standort: ' + Math.round(game.player.x / 32) + ' Meter vom Anfang. Ziele stehen unter der Karte.');
  const legend = node('p', '● Noa · 01 Station · E Gerät · ! Wächter · W Werkstatt · ◇ Umweg · ▣ Zelle · → Ausgang', 'route-legend');
  const route = node('ol', '', 'route-checklist');
  for (const point of points.filter(point => point.group === 'required')) {
    const item = node('li', '', point.done ? 'done' : '');
    item.append(node('span', point.done ? '✓' : point.symbol), node('span', point.name)); route.append(item);
  }
  const optional = node('div', '', 'route-detours');
  for (const point of points.filter(point => point.trackable && point.group !== 'workshop')) {
    const button = node('button'); button.type = 'button'; button.dataset.waypoint = point.id;
    button.setAttribute('aria-pressed', String(game.waypoint === point.id && !point.done));
    button.disabled = point.done;
    button.append(node('strong', (point.done ? '✓ ' : '') + point.name), node('span', point.description),
      node('small', point.done ? 'GEBORGEN' : game.waypoint === point.id ? 'MARKIERT · ERNEUT KLICKEN ZUM LÖSEN' : 'IM EMPFÄNGER MARKIEREN ↗'));
    button.onclick = () => {
      game.waypoint = game.waypoint === point.id ? null : point.id;
      renderMission(game);
      panel.querySelector('[data-waypoint="' + point.id + '"]').focus({ preventScroll: true });
    };
    optional.append(button);
  }
  const controls = node('div', '', 'route-controls');
  const workshop = points.filter(point => point.group === 'workshop')
    .sort((a, b) => Math.abs(a.x - game.player.x) - Math.abs(b.x - game.player.x))[0];
  if (workshop) {
    const button = node('button', 'NÄCHSTE WERKSTATT · ' + Math.ceil(Math.abs(workshop.x - game.player.x) / 32) + ' m');
    button.type = 'button'; button.id = 'mark-workshop';
    button.onclick = () => { game.waypoint = workshop.id; renderMission(game); document.getElementById('mark-workshop').focus({ preventScroll: true }); };
    controls.append(button);
  }
  const reset = node('button', 'HAUPTAUFTRAG VERFOLGEN'); reset.type = 'button'; reset.id = 'track-mission';
  reset.disabled = !target.optional;
  reset.onclick = () => { game.waypoint = null; renderMission(game); document.getElementById('primary-button').focus({ preventScroll: true }); };
  controls.append(reset);
  const tracking = node('p', target.optional ? 'MARKIERT / ' + target.text + ' · Der Richtungspfeil zeigt diesen Umweg.'
    : 'AKTIV / Hauptauftrag · Umwege sind freiwillig.', 'route-tracking');
  const layout = node('div', '', 'route-layout'), cartography = node('div'), tasks = node('div');
  cartography.append(map, legend); tasks.append(route, optional); layout.append(cartography, tasks);
  panel.replaceChildren(heading, layout, controls, tracking);
  mapObserver = new ResizeObserver(() => drawRoute(map, game, points, target));
  mapObserver.observe(map);
}

function drawRoute(canvas, game, points, target) {
  const width = canvas.clientWidth, height = canvas.clientHeight, ratio = window.devicePixelRatio;
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d'); ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const scale = Math.min((width - 44) / game.level.width, (height - 48) / game.level.height);
  const ox = (width - game.level.width * scale) / 2, oy = (height - game.level.height * scale) / 2;
  const x = value => ox + value * scale, y = value => oy + value * scale;
  ctx.fillStyle = '#0a2029'; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#32535b55'; ctx.lineWidth = 1;
  for (let gx = 20; gx < width; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, height); ctx.stroke(); }
  for (let gy = 10; gy < height; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke(); }
  for (const rect of game.terrain) {
    ctx.fillStyle = rect.oneWay ? '#91b5a8' : '#405e62';
    ctx.fillRect(x(rect.x), y(rect.y), rect.w * scale, Math.max(2, rect.h * scale));
  }
  ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  for (const point of points.filter(point => !point.done || point.group === 'required')) {
    const px = x(point.x), py = y(point.y);
    ctx.fillStyle = point.done ? '#86b79b' : point.id === game.waypoint ? '#f4c676' : point.group === 'required' ? '#dfba7a' : '#a3c8cc';
    ctx.fillRect(px - 3, py - 2, 6, 6);
    ctx.fillText(point.done ? '✓' : point.symbol, px, point.group === 'workshop' ? py + 17 : py - 6);
  }
  const px = x(game.player.x + game.player.w / 2), py = y(game.player.y + game.player.h / 2);
  ctx.strokeStyle = '#f0cc84'; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x(target.x), y(target.y)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#f5e9c8'; ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillText('NOA', Math.max(22, Math.min(width - 22, px)), Math.max(14, py - 22));
}
