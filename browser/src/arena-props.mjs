export const arenaProps = [
  { id: 'lamp', name: 'Hafenlaterne', w: 34, h: 86 },
  { id: 'crates', name: 'Versorgungskisten', w: 62, h: 42 },
  { id: 'antenna', name: 'Funkantenne', w: 48, h: 110 },
  { id: 'warning', name: 'Strahlenwarnung', w: 32, h: 58 },
  { id: 'buoy', name: 'Signalboje', w: 34, h: 54 },
  { id: 'garden', name: 'Pflanzkiste', w: 58, h: 38 },
];

export function drawArenaProps(ctx, props, time = 0) {
  for (const prop of props) {
    ctx.save(); ctx.translate(prop.x, prop.y);
    const pulse = .75 + Math.sin(time * 1.8 + prop.x) * .15;
    if (prop.kind === 'lamp') {
      ctx.fillStyle = '#d8b57918'; ctx.beginPath(); ctx.moveTo(-8, -70); ctx.lineTo(-48, 0); ctx.lineTo(48, 0); ctx.lineTo(8, -70); ctx.fill();
      ctx.fillStyle = '#46646a'; ctx.fillRect(-3, -78, 6, 78); ctx.fillRect(-11, -7, 22, 7); ctx.fillRect(-17, -86, 34, 10);
      ctx.fillStyle = '#dfc58b'; ctx.globalAlpha = pulse; ctx.fillRect(-12, -76, 24, 5);
    } else if (prop.kind === 'crates') {
      for (const [x, y] of [[-31, -23], [1, -23], [-16, -42]]) {
        ctx.fillStyle = '#455a58'; ctx.fillRect(x, y, 30, 22); ctx.fillStyle = '#88947b'; ctx.fillRect(x, y, 30, 3);
        ctx.fillStyle = '#233b40'; ctx.fillRect(x + 4, y + 7, 22, 11); ctx.fillStyle = '#c2a275'; ctx.fillRect(x + 12, y + 4, 5, 17);
      }
    } else if (prop.kind === 'antenna') {
      ctx.fillStyle = '#547b7a'; ctx.fillRect(-3, -108, 6, 108);
      for (const y of [-94, -76, -58]) { ctx.fillRect(-24, y, 48, 3); ctx.fillRect(-19, y - 5, 3, 13); ctx.fillRect(16, y - 5, 3, 13); }
      ctx.fillStyle = '#b9d3b1'; ctx.globalAlpha = pulse; ctx.fillRect(-3, -110, 6, 5);
    } else if (prop.kind === 'warning') {
      ctx.fillStyle = '#476469'; ctx.fillRect(-3, -55, 6, 55); ctx.fillStyle = '#c5a36d'; ctx.fillRect(-16, -58, 32, 29);
      ctx.fillStyle = '#263839'; ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(-13, -32); ctx.lineTo(13, -32); ctx.fill();
      ctx.fillStyle = '#dec28a'; ctx.fillRect(-2, -48, 4, 8); ctx.fillRect(-2, -37, 4, 3);
    } else if (prop.kind === 'buoy') {
      ctx.fillStyle = '#587c7c'; ctx.fillRect(-17, -9, 34, 9); ctx.fillRect(-10, -33, 20, 24); ctx.fillRect(-2, -50, 4, 18);
      ctx.fillStyle = '#bf9571'; ctx.fillRect(-10, -26, 20, 6); ctx.fillStyle = '#b5e0c2'; ctx.globalAlpha = pulse; ctx.fillRect(-6, -54, 12, 6);
    } else if (prop.kind === 'garden') {
      ctx.fillStyle = '#456754'; ctx.fillRect(-19, -31, 5, 19); ctx.fillRect(3, -38, 4, 26); ctx.fillRect(18, -29, 4, 17);
      ctx.fillStyle = '#92af7d'; ctx.fillRect(-24, -30, 13, 5); ctx.fillRect(-1, -36, 15, 5); ctx.fillRect(13, -27, 14, 5);
      ctx.fillStyle = '#6e7160'; ctx.fillRect(-29, -16, 58, 16); ctx.fillStyle = '#b2a17b'; ctx.fillRect(-29, -16, 58, 3); ctx.fillStyle = '#324d48'; ctx.fillRect(-24, -8, 48, 3);
    }
    ctx.restore();
  }
}
