export const skins = [
  { id: 'noa', name: 'Noa', requirement: 'Von Anfang an' },
  { id: 'rust', name: 'Rostläuferin', requirement: 'Güterzug abschließen', chapter: 3 },
  { id: 'garden', name: 'Gartenwache', requirement: 'Gläsernen Garten abschließen', chapter: 5 },
  { id: 'north', name: 'Nordstern', requirement: 'Geschichte abschließen', chapter: 8 },
  { id: 'ember', name: 'Glutwache', requirement: 'Nachtwache: Welle 5 bestehen', wave: 5 },
  { id: 'signal', name: 'Signalhüterin', requirement: 'Nachtwache: Welle 15 bestehen', wave: 15 },
  { id: 'storm', name: 'Sturmwache', requirement: 'Nachtwache: Welle 25 bestehen', wave: 25 },
];
export const skinUnlocked = (skin, completed, record) => (!skin.chapter || completed.has(skin.chapter)) && (!skin.wave || record >= skin.wave);
