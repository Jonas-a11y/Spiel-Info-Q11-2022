import { arenaFormations, arenaPressures, wavePlan, waveRoster } from './endless.mjs';
import { enemyNotes } from './bestiary.mjs';
import { operationPlan } from './nightwatch-ops.mjs';
import { conditions } from './nightwatch-conditions.mjs';
import { newArenaWave, customArenaLevel } from './custom-arena.mjs';

const $ = id => document.getElementById(id);
const node = (tag, text, className) => { const el = document.createElement(tag); if (text) el.textContent = text; if (className) el.className = className; return el; };

export function missionEditor(getDraft, commit) {
  function edit(change, message, refresh = true) { const next = structuredClone(getDraft()); change(next.mission); return commit(next, message, refresh); }
  $('mission-mode').onchange = event => edit(mission => { mission.waves = event.target.value === 'custom' ? [newArenaWave()] : []; }, 'Einsatzart geändert. Rückgängig stellt den bisherigen Wellenplan wieder her.');
  for (const [id, field] of [['mission-briefing', 'briefing'], ['mission-ending', 'ending'], ['mission-coins', 'startCoins']]) {
    $(id).onchange = event => edit(mission => { mission[field] = field === 'startCoins' ? Number(event.target.value) : event.target.value; }, 'Einsatz gespeichert.', false);
  }
  $('wave-add').onclick = () => edit(mission => mission.waves.push(newArenaWave()), 'Welle hinzugefügt.');
  function waveInfo(index, element) {
    const plan = wavePlan(index + 1, 'steady', customArenaLevel(getDraft()));
    const roster = waveRoster(plan), operation = operationPlan(index + 1);
    element.replaceChildren(node('span', plan.total + ' Gegner · Basisleben ' + plan.health + ' · Schaden ' + plan.damage + ' · Anflug alle ' + plan.spawnDelay.toFixed(2).replace('.', ',') + ' s' + (plan.boss ? ' · 1 Boss als letzter Gegner' : '')),
      node('span', enemyNotes(new Set(roster.keys())).map(enemy => roster.get(enemy.kind) + ' × ' + enemy.name).join(' · '), 'wave-roster'),
      node('span', operation.name + ' · +' + operation.reward + ' Münzen · ' + (plan.rescueRequired ? 'Für Abschluss nötig' : 'Freiwillig'), 'wave-roster'));
  }
  return function renderMission() {
    const draft = getDraft(), mission = draft.mission, enabled = mission.waves.length > 0;
    $('mission-mode').value = enabled ? 'custom' : 'endless';
    $('mission-briefing').value = mission.briefing; $('mission-ending').value = mission.ending; $('mission-coins').value = mission.startCoins;
    $('mission-ending').disabled = !enabled; $('wave-add').hidden = !enabled; $('wave-add').disabled = mission.waves.length >= 12;
    $('wave-count').textContent = enabled ? mission.waves.length + ' / 12 WELLEN · DANACH EINSATZABSCHLUSS' : 'NACHTWACHE · FORTLAUFENDE WELLEN';
    $('mission-waves').replaceChildren(...mission.waves.map((wave, index) => {
      const card = node('article', '', 'mission-wave'); card.dataset.wave = index;
      const heading = node('div', '', 'wave-card-heading'), title = node('h3', 'WELLE ' + String(index + 1).padStart(2, '0')); title.tabIndex = -1; heading.append(title);
      for (const [label, title, disabled, action] of [
        ['↑', 'Welle früher einsetzen', index === 0, waves => [waves[index - 1], waves[index]] = [waves[index], waves[index - 1]]],
        ['↓', 'Welle später einsetzen', index === mission.waves.length - 1, waves => [waves[index], waves[index + 1]] = [waves[index + 1], waves[index]]],
        ['+', 'Welle duplizieren', mission.waves.length === 12, waves => waves.splice(index + 1, 0, structuredClone(waves[index]))],
        ['×', 'Welle entfernen', mission.waves.length === 1, waves => waves.splice(index, 1)],
      ]) {
        const button = node('button', label); button.type = 'button'; button.title = title; button.setAttribute('aria-label', title + ' · Welle ' + (index + 1)); button.disabled = disabled;
        button.onclick = () => {
          if (!edit(m => action(m.waves), 'Wellenplan aktualisiert.')) return;
          const next = Math.min(index + (label === '↑' ? -1 : label === '↓' || label === '+' ? 1 : 0), getDraft().mission.waves.length - 1);
          $('mission-waves').children[next].querySelector('h3').focus({ preventScroll: true });
        }; heading.append(button);
      }
      card.append(heading);
      const fields = node('div', '', 'wave-fields'), info = node('p', '', 'wave-strength');
      for (const [key, title, choices] of [
        ['formation', 'FORMATION', arenaFormations.map(type => [type.id, type.name])],
        ['pressure', 'STÄRKE', arenaPressures.map((type, i) => [i + 1, (i + 1) + ' · ' + type.name])],
        ['weather', 'WETTER', conditions.map(type => [type.id, type.name])],
        ['count', 'GEGNERZAHL', null],
        ['rescueRequired', 'FUNKZIEL', [['false', 'Freiwillig'], ['true', 'Für Abschluss nötig']]],
      ]) {
        const label = node('label', title), input = node(choices ? 'select' : 'input'); input.dataset.field = key;
        if (key === 'rescueRequired') label.className = 'wave-objective';
        if (choices) input.replaceChildren(...choices.map(([value, name]) => { const option = node('option', name); option.value = value; return option; }));
        else { input.type = 'number'; input.min = 4; input.max = 40; input.step = 1; }
        input.value = wave[key]; input.onchange = () => {
          edit(m => { m.waves[index][key] = key === 'rescueRequired' ? input.value === 'true' : ['pressure', 'count'].includes(key) ? Number(input.value) : input.value; }, 'Welle ' + (index + 1) + ' gespeichert.', false);
          waveInfo(index, info);
        }; label.append(input); fields.append(label);
      }
      const label = node('label', 'FUNK VOR DIESER WELLE'), text = node('textarea'); text.rows = 2; text.maxLength = 180; text.value = wave.message; text.dataset.field = 'message'; text.placeholder = 'Was steht jetzt auf dem Spiel?';
      text.onchange = () => edit(m => { m.waves[index].message = text.value; }, 'Funkspruch gespeichert.', false); label.append(text);
      waveInfo(index, info); card.append(fields, info, label); return card;
    }));
  };
}
