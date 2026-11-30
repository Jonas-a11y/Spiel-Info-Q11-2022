export function drawWeather(ctx, game, time) {
  const weather = game.endless?.weather;
  if (!weather || weather.id === 'clear') return;
  ctx.save(); ctx.font = '9px Courier New'; ctx.textAlign = 'center'; ctx.lineWidth = 1;
  if (weather.id === 'storm') {
    ctx.fillStyle = '#8499b916';
    for (let i = 0; i < 7; i++) ctx.fillRect((i * 197 + time * 8) % 1320 - 160, 155 + i % 3 * 18, 250, 35);
  }
  const tide = weather.tide;
  if (tide) {
    const warning = game.time < tide.startsAt;
    ctx.strokeStyle = warning ? '#edbc7d' : '#9bdbb9';
    ctx.fillStyle = warning ? '#edbc7d0d' : '#5aaf963c';
    ctx.fillRect(tide.x, tide.y, tide.w, tide.h);
    ctx.setLineDash(warning ? [7, 5] : []);
    ctx.strokeRect(tide.x, tide.y, tide.w, tide.h); ctx.setLineDash([]);
    if (!warning) {
      const rise = Math.min(1, (game.time - tide.startsAt) / .6, (tide.endsAt - game.time) / .8);
      const surface = 580 - 60 * rise;
      ctx.fillStyle = '#73b49b48'; ctx.beginPath(); ctx.moveTo(tide.x, 580);
      for (let x = tide.x; x <= tide.x + tide.w; x += 6) ctx.lineTo(x, surface + Math.sin(x / 22 + time * 2) * 3);
      ctx.lineTo(tide.x + tide.w, 580); ctx.fill();
      ctx.fillStyle = '#b4d4bba0';
      for (let i = 0; i < 10; i++) ctx.fillRect(tide.x + (i * 47 + time * 12) % (tide.w - 22), surface + 12 + i % 3 * 13, 18, 2);
    }
    ctx.fillStyle = warning ? '#efc891' : '#c3e4c3';
    ctx.fillText(warning ? '☢ FLUT IN ' + Math.ceil(tide.startsAt - game.time) + ' s · ZUR MITTE' : '☢ VERSEUCHTES WASSER', tide.x + tide.w / 2, tide.y - 10);
  }
  const strike = weather.strike;
  if (strike) {
    const warning = !strike.hit;
    ctx.fillStyle = warning ? '#dab47f12' : '#bddafb40'; ctx.fillRect(strike.x - 42, 0, 84, strike.floor);
    ctx.strokeStyle = warning ? '#ecc992' : '#d6eaff'; ctx.setLineDash(warning ? [5, 7] : []);
    for (const x of [strike.x - 42, strike.x + 42]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, strike.floor); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(strike.x - 42, strike.floor); ctx.lineTo(strike.x + 42, strike.floor); ctx.stroke();
    if (warning) {
      ctx.fillStyle = '#eed5a9'; ctx.fillText('BLITZ · ' + Math.max(0, strike.at - game.time).toFixed(1) + ' s', strike.x, strike.floor - 16);
    } else {
      ctx.strokeStyle = '#e5f2ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(strike.x, 0);
      for (let y = 24; y < strike.floor; y += 24) ctx.lineTo(strike.x + (Math.floor(y / 24) % 2 ? -9 : 9), y);
      ctx.lineTo(strike.x, strike.floor); ctx.stroke();
    }
    if (strike.floor < 580) { ctx.fillStyle = '#b3dbc5'; ctx.fillText('DECKUNG', strike.x, strike.floor + 24); }
  }
  ctx.restore();
}
