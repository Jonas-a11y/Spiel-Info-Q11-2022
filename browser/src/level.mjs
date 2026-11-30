import { terrain } from './terrain.mjs';
import { terrain2 } from './terrain2.mjs';
import { archive, coast } from './new-levels.mjs';
import { story } from './story.mjs';
import { rail, gardens, seawall } from './extra-levels.mjs';
import { tunnels } from './tunnels.mjs';

export const level = {
  chapter: 1, title: 'Die letzte Frequenz', exitName: 'OSTTOR',
  width: 5600,
  height: 540,
  spawn: { x: 240, y: 404 },
  terrain: terrain.map(([x, y, w, h]) => ({ x, y, w, h, oneWay: h < 25 })),
  stations: [
    { x: 1010, floor: 460, name: 'Fabrikhof' },
    { x: 2490, floor: 330, name: 'Krananlage', kind: 'defend', duration: 12,
      droneSpawns: [{ x: 2330, floor: 245 }, { x: 2630, floor: 320 }] },
    { x: 4715, floor: 335, name: 'Sendemast', kind: 'cell' },
  ],
  enemies: [
    { x: 1170, floor: 460, hp: 2, interval: 2.6 },
    { x: 1370, floor: 380, hp: 2, interval: 2.3, kind: 'soldier', patrol: [1260, 1420] },
    { x: 1510, floor: 380, hp: 3, interval: 2.4 },
    { x: 1770, floor: 220, hp: 3, interval: 2.2 },
    { x: 2260, floor: 460, hp: 3, interval: 2.2 },
    { x: 3080, floor: 450, hp: 3, interval: 2.1 },
    { x: 3740, floor: 460, hp: 3, interval: 2.1 },
    { x: 4288, floor: 350, hp: 3, interval: 1.9 },
    { x: 5150, floor: 460, hp: 8, interval: 1.8, boss: true },
  ],
  coins: [
    [420, 390], [460, 350], [540, 345], [780, 340],
    [1300, 340], [1420, 330], [1770, 178], [1840, 178],
    [2330, 345], [2410, 295], [2660, 195], [3090, 205],
    [3190, 145], [3320, 205], [3600, 165], [3720, 185],
    [3920, 230], [4190, 315], [4380, 200], [4740, 90],
    [5070, 90], [5180, 90], [5290, 375],
  ],
  medkits: [[2020, 350], [3990, 442]],
  cells: [[4070, 434]],
  devices: [{ kind: 'workshop', x: 900, floor: 460 }, { kind: 'workshop', x: 3850, floor: 460 }],
  platforms: [],
  exit: { x: 5435, floor: 460 },
  radio: [
    [0, 'Hier ist Echo. Verbinde den Fabrikhof. Miras Spur führt durch das Osttor. Bleib in Bewegung.'],
    [2130, 'Die Krananlage braucht zwölf Sekunden für den Uplink. Bleib am Terminal und halte die Drohnen fern.'],
    [3880, 'Die Energiezelle liegt unter dem Gerüst. Nimm sie mit zum Sendemast. Q bringt dich aus der Schusslinie.'],
    [4910, 'Der Torwächter erfasst deine Position vor dem Schuss. Weiche aus, sobald die Ziellinie steht.'],
  ],
};

const platforms = [{ x: 3895, y: 375, w: 48, h: 8, oneWay: true },
  { x: 4100, y: 365, w: 100, h: 8, oneWay: true },
  { x: 4290, y: 325, w: 100, h: 8, oneWay: true }];

export const chapterTwo = {
  chapter: 2, title: 'Jenseits der Mauer', exitName: 'WALDPASSAGE',
  width: 5600, height: 540, spawn: { x: 200, y: 409 },
  terrain: [...terrain2.map(([x, y, w, h]) => ({ x, y, w, h, oneWay: h < 25 })), ...platforms],
  platforms,
  stations: [
    { x: 1000, floor: 315, name: 'Hausruinen' },
    { x: 3270, floor: 320, name: 'Dachrelais', kind: 'cell' },
    { x: 4490, floor: 250, name: 'Baumhaus', kind: 'defend', duration: 14 },
  ],
  enemies: [
    { x: 470, floor: 465, hp: 2, interval: 2.8, kind: 'soldier', patrol: [390, 500] },
    { x: 930, floor: 315, hp: 2, interval: 2.5, kind: 'soldier', patrol: [855, 935] },
    { x: 1690, floor: 465, hp: 2, interval: 2.4, kind: 'soldier', patrol: [1650, 1780] },
    { x: 2350, floor: 320, hp: 3, interval: 2.3 },
    { x: 2940, floor: 320, hp: 2, interval: 2.2, kind: 'soldier', patrol: [2870, 2990] },
    { x: 3830, floor: 380, hp: 3, interval: 2.1 },
    { x: 4830, floor: 465, hp: 2, interval: 2, kind: 'soldier', patrol: [4760, 4910] },
    { x: 5230, floor: 465, hp: 10, interval: 1.8, boss: true },
  ],
  coins: [[550, 360], [765, 215], [880, 280], [1190, 120], [1800, 285],
    [2180, 280], [2430, 130], [2860, 145], [3220, 280], [3440, 125],
    [3900, 320], [4150, 335], [4340, 285], [4470, 210], [4910, 385], [5450, 420]],
  medkits: [[1500, 445], [4040, 445], [4970, 445]],
  cells: [[1840, 294]],
  devices: [{ kind: 'workshop', x: 1440, floor: 465 }, { kind: 'workshop', x: 3980, floor: 465 }],
  clues: [{ x: 4450, floor: 250, name: 'Miras Schal',
    speaker: 'NOA', message: 'Ihr roter Schal. Die Naht, die ich geflickt habe … Mira war hier. Und auf dem Empfänger steht: Aufzeichnung, vor 72 Stunden. Ich folge einer Nachricht.' }],
  exit: { x: 5460, floor: 465 },
  radio: [
    [0, 'Echo hier. Nutze den Schutt in den Hausruinen, um zum ersten Relais aufzusteigen.'],
    [1460, 'Im ersten Stock liegt eine Energiezelle. Ohne sie bleibt das Dachrelais dunkel.'],
    [3260, 'Setze die Zelle ein. Mit S geht es vom Dachrelais nach unten durch die Hauspassage.'],
    [3990, 'Die Gerüste führen zum Baumhaus. Halte dort die Verbindung, dann öffnet sich die Waldpassage.'],
    [5010, 'Wiederholer aktiv. Nächster Knoten: Block 7, Notfallarchiv. Mira … Übertragung unterbrochen.'],
  ],
};

export const chapters = [level, chapterTwo, rail, tunnels, gardens, archive, seawall, coast].map((level, index) => ({
  ...level, chapter: index + 1, story: story[index],
  music: ['city', 'forest', 'city', 'archive', 'forest', 'archive', 'coast', 'coast'][index],
}));
