export const routes = [
  [{ x: 1010, floor: 460, station: 0 }, { x: 2330, floor: 380 },
    { x: 2490, floor: 330, station: 1 }, { x: 4070, floor: 460, cell: true },
    { x: 4500, floor: 365 }, { x: 4715, floor: 335, station: 2 }, { x: 5435, floor: 460 }],
  [{ x: 605, floor: 395 }, { x: 684, floor: 315 }, { x: 765, floor: 250 },
    { x: 1000, floor: 315, station: 0 }, { x: 1840, floor: 320, cell: true },
    { x: 2640, floor: 380 }, { x: 2830, floor: 320 },
    { x: 3270, floor: 320, station: 1 }, { x: 3300, floor: 465, drop: true }, { x: 3918, floor: 375 }, { x: 4150, floor: 365 },
    { x: 4340, floor: 325 }, { x: 4490, floor: 250, station: 2 }, { x: 5460, floor: 465 }],
  [{ x: 410, floor: 650, station: 0 }, { x: 970, floor: 560 }, { x: 1230, floor: 470 }, { x: 1360, floor: 470, cell: true },
    { x: 920, floor: 650, station: 1 }, { x: 2910, floor: 570 }, { x: 3210, floor: 490, station: 2 }, { x: 3480, floor: 650 }],
  [{ x: 470, floor: 780, station: 0 }, { x: 760, floor: 690 }, { x: 1030, floor: 600 },
    { x: 1310, floor: 510, cell: true }, { x: 1610, floor: 600, lift: 0 },
    { x: 1750, floor: 600, jump: true }, { x: 1870, floor: 600, station: 1 },
    { x: 2250, floor: 680 }, { x: 2540, floor: 720, device: 1 }, { x: 2900, floor: 690 },
    { x: 3180, floor: 600, device: 2 }, { x: 3860, floor: 780 }],
  [{ x: 470, floor: 750, station: 0 }, { x: 780, floor: 660 }, { x: 1110, floor: 570 }, { x: 1470, floor: 490, station: 1 },
    { x: 1930, floor: 660 }, { x: 2220, floor: 570 }, { x: 2600, floor: 650 }, { x: 2860, floor: 750, station: 2 }, { x: 3300, floor: 750 }],
  [{ x: 380, floor: 640, station: 0 }, { x: 560, floor: 590 }, { x: 810, floor: 540, cell: true },
    { x: 1200, floor: 400, lift: 0 }, { x: 1520, floor: 400, station: 1 },
    { x: 1940, floor: 490, device: 1 }, { x: 2580, floor: 550 }, { x: 2890, floor: 460 },
    { x: 4000, floor: 640, station: 2 }, { x: 4240, floor: 555 }, { x: 4430, floor: 515 }, { x: 4680, floor: 640 }],
  [{ x: 380, floor: 760, station: 0 }, { x: 660, floor: 670 }, { x: 940, floor: 580 }, { x: 1040, floor: 580, cell: true },
    { x: 1900, floor: 660 }, { x: 2280, floor: 560, station: 1 }, { x: 2750, floor: 650, device: 2 },
    { x: 3570, floor: 760, station: 2, drop: true }, { x: 3900, floor: 760 }],
  [{ x: 570, floor: 700 }, { x: 860, floor: 620, station: 0 }, { x: 1220, floor: 800, device: 0 },
    { x: 2840, floor: 750 }, { x: 3020, floor: 700, cell: true }, { x: 3560, floor: 800, station: 1 },
    { x: 3840, floor: 540, lift: 0 }, { x: 4110, floor: 540 },
    { x: 4260, floor: 445 }, { x: 4460, floor: 350, station: 2 }, { x: 4770, floor: 350 }],
];

export function createPilot(chapter, startX = 0) {
  const route = routes[chapter - 1];
  let index = route.findIndex(target => target.x >= startX - 20);
  let stationaryTicks = 0;
  let lastX = 0;
  return game => {
    const p = game.player;
    const waypoint = route[index];
    const station = waypoint.station === undefined ? null : game.stations[waypoint.station];
    const target = station?.kind === 'escort' && station.started ? { ...waypoint, x: station.x, floor: station.floor } : waypoint;
    const gap = target.x - p.x - p.w / 2;
    const feet = p.y + p.h;
    const arrived = Math.abs(gap) < 20 && Math.abs(feet - target.floor) < 30 && p.grounded;
    const device = target.device === undefined ? null : game.devices[target.device];
    const nearest = game.enemies.filter(enemy => enemy.hp > 0).sort((a, b) =>
      Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    const axis = Math.abs(gap) > 10 ? Math.sign(gap) : 0;
    const ahead = { x: p.x + (axis > 0 ? p.w : -35), y: p.y, w: 35, h: p.h };
    const obstacle = game.terrain.some(rect => !rect.oneWay && ahead.x < rect.x + rect.w
      && ahead.x + ahead.w > rect.x && ahead.y < rect.y + rect.h && ahead.y + ahead.h > rect.y + 6);
    const climb = target.floor < feet - 25 && Math.abs(gap) < 240 && game.terrain.some(rect =>
      rect.y < feet - 8 && rect.y >= feet - 130 && rect.x <= p.x + p.w + 105 && rect.x + rect.w >= p.x - 15);
    const incoming = game.bullets.some(bullet => bullet.enemy
      && Math.abs(bullet.x - p.x) < 100 && Math.abs(bullet.y - p.y - p.h / 2) < 45);
    stationaryTicks = Math.abs(p.x - lastX) < 0.05 ? stationaryTicks + 1 : 0;
    lastX = p.x;
    if (arrived && (!station || station.active) && (!device || device.active) && (!target.cell || game.carried) && index < route.length - 1) index++;
    const aligned = station?.kind === 'beacon' && Math.abs(station.bearing - station.targetBearing) < .1;
    return { axis, interactPressed: arrived && (station?.kind !== 'beacon' || !station.started || (aligned && !station.locked)),
      interactHeld: arrived && (Boolean(device) || aligned || station?.kind === 'repair'), jumpHeld: true, dropPressed: Boolean(target.drop),
      jumpPressed: p.grounded && target.lift === undefined && (obstacle || climb
        || (!arrived && (target.jump || stationaryTicks > 50)) || incoming),
      shootHeld: Boolean(nearest), aim: nearest
        ? { x: nearest.x + nearest.w / 2, y: nearest.y + nearest.h * 0.4 }
        : { x: p.x + 300, y: p.y + 25 },
    };
  };
}
