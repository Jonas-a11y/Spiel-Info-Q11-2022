import { VIEW_WIDTH as W, VIEW_HEIGHT as H } from './render.mjs';

export function renderScene(canvas, game, assets, time, reducedMotion) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const chapter = game.level.chapter;
  const motion = reducedMotion ? 0 : time;
  const ending = game.level.finale && game.phase === 'complete';
  const scale = ending ? .65 : 1;
  const x = (ending ? 3940 : [1450, 4230, 700, 1700, 1150, 2220, 1220, 4220, 0][chapter - 1]) + Math.sin(motion * .08) * 18;
  const y = ending ? 0 : [40, 30, 260, 390, 320, 150, 250, 130, 120][chapter - 1];
  const theme = game.level.theme;
  ctx.fillStyle = '#17333f';
  ctx.fillRect(0, 0, W, H);
  if (theme) {
    ctx.drawImage(assets[theme + '-back'], -x * scale, -y * scale, game.level.width * scale, game.level.height * scale);
    ctx.drawImage(assets[theme + '-front'], -x * scale, -y * scale, game.level.width * scale, game.level.height * scale);
  } else {
    ctx.drawImage(assets.sky, -x * .2, -y);
    ctx.drawImage(assets[chapter === 1 ? 'ruins' : 'ruins-2'], chapter === 1 ? -x * .45 : -x, -y);
    ctx.drawImage(assets[chapter === 1 ? 'foreground' : 'foreground-2'], -x, -y);
  }
  ctx.fillStyle = '#09212c60';
  ctx.fillRect(0, 0, W, H);
  if (!theme || theme === 'coast') {
    for (let band = 0; band < 3; band++) {
      ctx.strokeStyle = ['#ad8b693f', '#7d706339', '#c7997229'][band];
      ctx.lineWidth = 28;
      ctx.beginPath();
      for (let i = 0; i <= W; i += 8) {
        const yy = 32 + band * 23 + Math.sin(i / 145 + motion * .1 + band) * 26;
        if (i === 0) ctx.moveTo(i, yy); else ctx.lineTo(i, yy);
      }
      ctx.stroke();
    }
  }
  if (ending) {
    const fade = Math.min(1, time / 4);
    const bx = (4755 - x) * scale, by = (282 - y) * scale;
    const sweep = Math.sin(motion * .35) * 130;
    const beam = ctx.createLinearGradient(bx, by, 0, by + sweep);
    beam.addColorStop(0, '#ffedb8bb');
    beam.addColorStop(1, '#ffedb800');
    ctx.fillStyle = beam;
    ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(0, by + sweep - 100);
    ctx.lineTo(0, by + sweep + 100); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff4c9';
    ctx.fillRect(bx - 10, by - 10, 20, 20);
    const shipX = reducedMotion ? 610 : 655 - Math.min(time, 32) * 1.4;
    ctx.fillStyle = '#506972';
    ctx.beginPath(); ctx.moveTo(shipX, 365); ctx.lineTo(shipX + 90, 365);
    ctx.lineTo(shipX + 72, 378); ctx.lineTo(shipX + 15, 378); ctx.fill();
    ctx.fillRect(shipX + 38, 342, 30, 23);
    ctx.fillRect(shipX + 56, 323, 3, 20);
    ctx.fillStyle = '#ffe3a4';
    ctx.fillRect(shipX + 44, 346, 18, 6);
    ctx.fillRect(shipX + 56, 321, 3, 3);
    ctx.fillStyle = '#9ebcbb';
    ctx.fillRect(shipX + 70, 381, 40, 2);
    ctx.globalAlpha = 1;
    const dawn = ctx.createLinearGradient(0, 0, 0, H);
    dawn.addColorStop(0, '#e4b39100'); dawn.addColorStop(1, '#e4b39140');
    ctx.fillStyle = dawn; ctx.fillRect(0, 0, W, H);
  }
  for (let i = 0; i < 40; i++) {
    const px = ((i * 151 - motion * 11) % W + W) % W;
    const py = (i * 47 + motion * 16) % H;
    ctx.fillStyle = i % 5 ? '#c6d1c84a' : '#e4b47b70';
    ctx.fillRect(px, py, i % 5 ? 1 : 2, 2);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, '#09151d44'); shade.addColorStop(.42, '#09151d00');
  shade.addColorStop(1, ending ? '#09151d66' : '#09151def');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
}
