export function drawClues(ctx, game, time) {
  for (const clue of game.clues) {
    const x = clue.x, y = clue.floor - 54;
    if (clue.kind === 'record') {
      ctx.fillStyle = '#475b5c'; ctx.fillRect(x - 17, y + 8, 34, 46);
      ctx.fillStyle = '#142c33'; ctx.fillRect(x - 13, y + 12, 26, 18);
      ctx.fillStyle = clue.found ? '#8bbcaa' : '#e8bd73';
      for (let row = 0; row < 3; row++) ctx.fillRect(x - 9, y + 16 + row * 4, 14 + row * 2, 2);
      ctx.fillStyle = '#d1c9a2'; ctx.fillRect(x - 12, y + 34, 18, 3);
      ctx.font = '8px Courier New'; ctx.textAlign = 'center';
      ctx.fillText(clue.found ? 'PROTOKOLL GESICHERT' : 'SCHICHTPROTOKOLL', x, y - 7);
      continue;
    }
    const sway = Math.round(Math.sin(time * 2) * 2);
    ctx.fillStyle = '#2c3935';
    ctx.fillRect(x - 14, y - 4, 30, 4);
    ctx.fillRect(x + 10, y, 4, 54);
    ctx.fillStyle = '#612c31';
    ctx.fillRect(x - 5, y - 2, 16, 8);
    ctx.fillRect(x - 7 + sway, y + 4, 8, 29);
    ctx.fillRect(x + 3 - sway, y + 4, 8, 20);
    ctx.fillStyle = '#db8874';
    ctx.fillRect(x - 5, y, 14, 2);
    ctx.fillRect(x - 5 + sway, y + 5, 2, 25);
    ctx.fillRect(x + 5 - sway, y + 18, 6, 2);
    ctx.fillStyle = '#e4c9a3';
    for (let i = 0; i < 3; i++) ctx.fillRect(x - 7 + sway + i * 3, y + 33, 1, 4);
    ctx.font = '8px Courier New'; ctx.textAlign = 'center';
    ctx.fillStyle = clue.found ? '#c9b49a' : '#eed3b0';
    ctx.fillText(clue.found ? 'MIRAS SCHAL' : 'MIRAS SPUR', x, y - 14);
  }
}

export function drawBreach(ctx, game, time, reducedMotion) {
  if (!game.level.breach) return;
  const incident = game.breach;
  const elapsed = incident ? game.time - incident.at : 0;
  if (incident) {
    const dip = reducedMotion ? .12 : Math.max(.12, .42 * Math.sin(Math.min(Math.PI, elapsed * 1.4)));
    ctx.fillStyle = 'rgba(7, 17, 23, ' + dip + ')';
    ctx.fillRect(0, 0, game.level.width, game.level.height);
  }
  ctx.save();
  ctx.translate(game.level.breach.offset || 0, 0);
  for (const x of [2870, 3120, 3370]) {
    ctx.fillStyle = '#273b42'; ctx.fillRect(x - 12, 448, 24, 14);
    ctx.fillStyle = incident ? '#ee9e6f' : '#8bab99';
    ctx.fillRect(x - 8, 452, 16, 6);
    if (!incident) continue;
    ctx.globalAlpha = reducedMotion ? .18 : .12 + Math.sin(time * 3) * .06;
    ctx.fillStyle = '#e6935c';
    ctx.beginPath(); ctx.moveTo(x, 460); ctx.lineTo(x - 60, 640); ctx.lineTo(x + 60, 640); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.font = '10px Courier New'; ctx.textAlign = 'center';
  ctx.fillStyle = incident ? '#f2be82' : '#b3ccba';
  ctx.fillText(!incident ? '↑ WARTUNGSWEG · KÜSTENAUFZUG →' : incident.opened
    ? 'HÜLLENBRUCH · OBEN BLEIBEN →' : 'DRUCKVERLUST · ' + Math.ceil(game.level.breach.warning - elapsed) + ' s', 3110, 432);
  if (!incident?.opened) { ctx.restore(); return; }
  ctx.fillStyle = '#e9b775';
  ctx.fillRect(2890, 466, 3, 50); ctx.fillRect(2893, 509, 8, 3); ctx.fillRect(2900, 509, 3, 24);
  ctx.fillStyle = '#cfaa784d';
  for (let i = 0; i < 40; i++) {
    const age = reducedMotion ? i * .07 : (time * .4 + i * .13) % 1;
    ctx.fillRect(2890 + (i * 47 % 470), 475 + (age * 165 % 165), 2 + i % 3, 3);
  }
  ctx.restore();
}

export function drawDevices(ctx, game, assets, time) {
  if (game.level.theme === 'tunnels') {
    const water = game.stations[1].active ? 858 : 795;
    ctx.fillStyle = '#3b7c8550'; ctx.fillRect(1520, water, 1200, 880 - water);
    ctx.fillStyle = '#9dccbe80';
    for (let i = 0; i < 32; i++) ctx.fillRect(1530 + (i * 37 + time * 8) % 1170, water + Math.sin(i + time) * 2, 19, 2);
  }
  ctx.font = '8px Courier New'; ctx.textAlign = 'center';
  for (const device of game.devices) {
    const x = device.x, y = device.floor;
    if (device.gate) {
      const g = device.gate;
      ctx.fillStyle = '#1b3037'; ctx.fillRect(g.x - 5, g.y, 5, g.h); ctx.fillRect(g.x + g.w, g.y, 5, g.h);
      if (!device.active) {
        ctx.fillStyle = '#6b7771'; ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.fillStyle = '#343f43';
        for (let sy = 0; sy < g.h; sy += 18) ctx.fillRect(g.x, sy, g.w, 4);
        ctx.fillStyle = '#ddb563'; ctx.fillRect(g.x + 6, g.h - 90, g.w - 12, 6);
      }
    }
    if (device.bridge) {
      const bridge = device.bridge, by = bridge.y - 160 * (1 - device.progress / device.duration);
      ctx.strokeStyle = '#93a393'; ctx.lineWidth = 2;
      for (const sx of [bridge.x + 12, bridge.x + bridge.w - 12]) {
        ctx.beginPath(); ctx.moveTo(sx, 425); ctx.lineTo(sx, by); ctx.stroke();
      }
      ctx.fillStyle = '#53676a'; ctx.fillRect(bridge.x, by, bridge.w, 12);
      ctx.fillStyle = '#d9bd80';
      for (let sx = bridge.x; sx < bridge.x + bridge.w; sx += 24) ctx.fillRect(sx, by, 12, 3);
    }
    if (device.kind === 'workshop') {
      ctx.fillStyle = '#16292f'; ctx.fillRect(x - 23, y - 58, 46, 58);
      ctx.fillStyle = '#aa8960'; ctx.fillRect(x - 19, y - 54, 38, 35);
      ctx.fillStyle = '#263e43'; ctx.fillRect(x - 15, y - 50, 30, 19);
      ctx.fillStyle = '#b8d4bd'; ctx.fillRect(x - 10, y - 42, 20, 3); ctx.fillRect(x - 2, y - 48, 4, 15);
      ctx.fillStyle = '#eac780'; ctx.fillRect(x + 10, y - 25, 4, 8);
      ctx.fillStyle = '#c5af7d'; ctx.fillText('WERKSTATT ◈', x, y - 69);
    } else if (device.kind === 'cache') {
      ctx.fillStyle = '#745e46'; ctx.fillRect(x - 25, y - 33, 50, 33);
      ctx.strokeStyle = '#c2a872'; ctx.lineWidth = 4; ctx.strokeRect(x - 23, y - 31, 46, 29);
      ctx.fillStyle = device.active ? '#243c3a' : '#e1c982'; ctx.fillRect(x - 5, y - 25, 10, 14);
      ctx.fillStyle = '#dbcca3'; ctx.fillText(device.active ? 'GEBORGEN' : device.name.toUpperCase() + ' ◈', x, y - 45);
    } else if (device.kind === 'rescue') {
      ctx.fillStyle = '#bdac70'; ctx.fillRect(x - 29, y - 78, 58, 78);
      ctx.fillStyle = '#162b33'; ctx.fillRect(x - 23, y - 71, 46, 71);
      if (!device.active) {
        ctx.fillStyle = '#687b76'; ctx.fillRect(x - 20, y - 67, 40, 66);
        ctx.fillStyle = '#142d35'; ctx.fillRect(x - 15, y - 59, 30, 15);
      }
      const walk = device.active ? Math.min(55, (game.time - device.activatedAt) * 18) : 0;
      ctx.save();
      if (!device.active) {ctx.beginPath();ctx.rect(x - 15, y - 59, 30, 15);ctx.clip();}
      ctx.drawImage(assets['ila-portrait'], x + walk - 12, y - 58, 30, 58);
      for (const offset of [19, 32]) {
        ctx.fillStyle = '#d6b486'; ctx.fillRect(x + walk + offset, y - 29, 7, 7);
        ctx.fillStyle = offset === 19 ? '#a86e54' : '#749d91'; ctx.fillRect(x + walk + offset, y - 22, 7, 17);
        ctx.fillStyle = '#344d50'; ctx.fillRect(x + walk + offset, y - 5, 3, 5); ctx.fillRect(x + walk + offset + 5, y - 5, 2, 5);
      }
      ctx.restore();
      ctx.fillStyle = '#e3d39a'; ctx.fillText(device.active ? 'ILA · WIR SIND DRAUSSEN' : 'SCHUTZRAUM · KLOPFEN', x, y - 87);
    } else {
      ctx.fillStyle = '#6f8b85'; ctx.fillRect(x - 5, y - 50, 10, 50);
      ctx.save();ctx.translate(x, y - 38);ctx.rotate(device.progress * Math.PI * 3);
      ctx.strokeStyle = device.active ? '#a3c7a6' : '#c7805d'; ctx.lineWidth = 4;
      ctx.beginPath();ctx.arc(0, 0, 16, 0, Math.PI * 2);ctx.moveTo(-15, 0);ctx.lineTo(15, 0);ctx.moveTo(0, -15);ctx.lineTo(0, 15);ctx.stroke();ctx.restore();
      ctx.fillStyle = '#d2bf95'; ctx.fillText(device.name.toUpperCase(), x, y - 67);
    }
    if (device.duration && !device.active) {
      ctx.fillStyle = '#10262e'; ctx.fillRect(x - 24, y - 11, 48, 4);
      ctx.fillStyle = '#c7d7ad'; ctx.fillRect(x - 24, y - 11, 48 * device.progress / device.duration, 4);
    }
  }
}

export function drawBeacon(ctx, game) {
  const station = game.stations.find(station => station.kind === 'beacon');
  if (!station) return;
  const x = station.x + 295, y = station.floor - 68;
  const target = Math.PI + station.targetBearing;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#8fdfb641';
  ctx.beginPath();ctx.moveTo(0, 0);ctx.arc(0, 0, 370, target - .12, target + .12);ctx.closePath();ctx.fill();
  ctx.fillStyle = '#b6dec2'; ctx.font = '9px Courier New';ctx.textAlign = 'center';
  ctx.fillText('NORDSTERN', Math.cos(target) * 320, Math.sin(target) * 320 + 20);
  if (station.started) {
    const angle = Math.PI + station.bearing;
    ctx.fillStyle = station.progress || station.active ? '#f9e5a855' : '#d5dec52c';
    ctx.beginPath();ctx.moveTo(0, 0);ctx.arc(0, 0, 700, angle - .055, angle + .055);ctx.closePath();ctx.fill();
    ctx.fillStyle = '#ffe5a5';ctx.fillRect(-8, -6, 16, 12);
  }
  ctx.restore();
  if (station.started && !station.active) {
    ctx.fillStyle = '#102b34';ctx.fillRect(station.x - 40, station.floor - 101, 80, 5);
    ctx.fillStyle = '#b5ddaa';ctx.fillRect(station.x - 40, station.floor - 101, 80 * station.progress / station.duration, 5);
  }
}
