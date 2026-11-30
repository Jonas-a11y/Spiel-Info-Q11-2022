export async function loadAssets(onProgress = () => {}) {
  const names = ['sky', 'ruins', 'foreground', 'player-run', 'player-jump',
    'player-crouch', 'turret', 'turret-barrel', 'coins', 'signal', 'gate', 'medkit',
    'ruins-2', 'foreground-2', 'soldier-idle', 'soldier-walk', 'cell', 'drone', 'platform',
    'magazine-reload', ...[1, 2, 3, 4].map(i => 'magazine-shot-' + i),
    'archive-back', 'archive-front', 'coast-back', 'coast-front', 'tunnels-back', 'tunnels-front',
    'night-dock-back', 'night-breakwater-back',
    'lift', 'vent', 'radiation-sign', 'echo-portrait', 'ila-portrait', 'mira-portrait', 'health', ...['rail', 'gardens', 'seawall', 'night'].flatMap(theme => [theme + '-back', theme + '-front']),
    ...['rust', 'garden', 'north', 'ember', 'signal', 'storm'].flatMap(skin => ['player-run', 'player-jump', 'player-crouch', 'player-portrait'].map(sprite => sprite + '-' + skin))];
  let loaded = 0;
  onProgress(loaded, names.length);
  const entries = await Promise.all(names.map(name => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => { onProgress(++loaded, names.length); resolve([name, image]); };
    image.onerror = () => reject(new Error('Bild konnte nicht geladen werden: ' + name));
    image.src = './assets/' + name + '.png';
  })));
  return Object.fromEntries(entries);
}
