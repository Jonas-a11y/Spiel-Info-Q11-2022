import { weapons, modules, weaponStats, weaponCost, moduleCost, maxHealth, buyItem, equipWeapon, shopOffers, rerollCost, rerollShop, hasModuleUpgrades } from './arsenal.mjs';
import { drawWeaponIcon } from './render.mjs';
import { buildDefense, defenseCost, defenseHealth, towerStats, turretTypes, specializeTower, targetModes, setTargetMode, coreUpgrade, upgradeCore } from './defenses.mjs';
import { research, researchCost, buyResearch, overdriveMultiplier, upgradeUnlocked } from './nightwatch-upgrades.mjs';
import { arenaForWave } from './nightwatch-arenas.mjs';
import { wavePlan, waveRoster } from './endless.mjs';
import { enemyNotes } from './bestiary.mjs';
import { operationPlan, nightwatchTransmission, pulseStats } from './nightwatch-ops.mjs';
import { skins } from './cosmetics.mjs';
import { contracts, contractReward, selectContract, conditionForWave } from './nightwatch-conditions.mjs';
import { drawTacticalMap } from './nightwatch-ui.mjs';
const $ = id => document.getElementById(id);
const node = (tag, text, className) => {
  const el = document.createElement(tag); if (text) el.textContent = text; if (className) el.className = className; return el;
};
const number = value => Number(value.toFixed(2)).toLocaleString('de-DE');
function weaponNumbers(stats, damageBoost) {
  return number(stats.damage * damageBoost) + (stats.pellets > 1 ? ' × ' + stats.pellets : '') + ' Schaden · ' + stats.magazine + ' Schuss · ' + number(1 / stats.interval) + '/s · ' + number(stats.reload) + ' s Laden';
}
function towerNumbers(stats) {
  if (stats.damage === 0) return stats.shots + ' Geschoss' + (stats.shots > 1 ? 'e' : '') + ' pro Aktivierung · ' + number(stats.interval) + ' s Pause · ' + stats.range + ' Reichweite';
  const effect = stats.chain ? ' · ' + stats.chain + (stats.chain === 1 ? ' Kettensprung' : ' Kettensprünge')
    : stats.slow ? ' · ' + number(stats.slow) + ' s Frost' : stats.pierce ? ' · durchschlägt ' + (stats.pierce + 1) + ' Ziele' : '';
  return number(stats.damage) + (stats.shots > 1 ? ' × ' + stats.shots : '') + ' Schaden · ' + number(1 / stats.interval) + '/s · ' + stats.range + ' Reichweite' + effect;
}
export function renderWorkshop(game, saveGame) {
  const inv = game.inventory, damageBoost = overdriveMultiplier(game);
  const refresh = () => {
    const active = document.activeElement;
    const key = ['item', 'equip', 'build', 'repair', 'specialize', 'core', 'research', 'site'].find(key => active.dataset[key]);
    const selector = key ? '[data-' + key + '="' + active.dataset[key] + '"]' : active.id ? '#' + active.id : null;
    renderWorkshop(game, saveGame);
    saveGame();
    const replacement = selector && document.querySelector(selector);
    if (replacement && !replacement.disabled) replacement.focus({ preventScroll: true });
    else if (selector) {
      const fallback = game.endless ? document.querySelector('[data-shop-tab="' + (game.shop.tab || 'loadout') + '"]') : $('workshop-loadout');
      fallback.focus({ preventScroll: true });
    }
  };
  renderNightwatch(game, refresh);
  $('checkpoint-status').hidden = false;
  if (game.level.customArena) {
    $('checkpoint-status').textContent = 'PROBESPIEL · Dein Entwurf ist im Editor gespeichert. Dieser Lauf verändert keine Rekorde oder Nachtwache-Speicherstände.';
  }
  $('workshop-balance').textContent = 'VORRAT · ' + inv.coins + ' MÜNZEN' + (game.endless ? ' · ' + game.endless.cores + (game.endless.cores === 1 ? ' BAUKERN' : ' BAUKERNE') : '');
  $('workshop-status').textContent = game.notice?.text || 'Käufe gelten für diesen Lauf. Module stapeln sich; Stufe III entwickelt eine Waffe weiter.';
  $('workshop-arsenal').replaceChildren(...weapons.map(weapon => {
    const tier = inv.weapons[weapon.id], stats = weaponStats(inv, weapon.id, Math.max(1, tier));
    const card = node('article', '', 'weapon-card' + (inv.weapon === weapon.id ? ' equipped' : ''));
    const icon = node('canvas'); icon.width = 132; icon.height = 42; icon.setAttribute('aria-hidden', 'true');
    drawWeaponIcon(icon, stats);
    const heading = node('h3', stats.name);
    card.append(icon, node('span', tier ? 'STUFE ' + tier + ' / 3' : 'NEUE WAFFE', 'micro-label'), heading,
      node('p', weaponNumbers(stats, damageBoost)), node('small', weapon.role));
    if (tier > 0 && tier < 3) {
      const next = weaponStats(inv, weapon.id, tier + 1);
      const changes = [number(stats.damage * damageBoost) + ' → ' + number(next.damage * damageBoost) + ' Schaden'];
      if (stats.magazine !== next.magazine) changes.push(stats.magazine + ' → ' + next.magazine + ' Ladungen');
      if (stats.pellets !== next.pellets) changes.push(stats.pellets + ' → ' + next.pellets + ' Splitter');
      if (stats.chain !== next.chain) changes.push(stats.chain + ' → ' + next.chain + ' Kettensprünge');
      if (stats.pierce !== next.pierce) changes.push('Durchschlägt ein weiteres Ziel');
      card.append(node('p', 'STUFE ' + (tier + 1) + (tier === 2 ? ' · ' + next.name : '') + '\n' + changes.join(' · '), 'next-tier'));
    }
    const actions = node('div', '', 'weapon-actions');
    const cost = weaponCost(inv, weapon);
    const buy = node('button', tier === 3 ? 'VOLL ENTWICKELT' : (tier ? 'AUFWERTEN' : 'KAUFEN') + ' · ' + cost + ' ◈' + (inv.coins < cost ? ' · ' + (cost - inv.coins) + ' FEHLEN' : ''));
    buy.dataset.item = weapon.id; buy.disabled = tier === 3 || inv.coins < cost;
    buy.onclick = () => { buyItem(game, weapon.id); refresh(); };
    actions.append(buy);
    if (tier) {
      const equip = node('button', inv.weapon === weapon.id ? 'AUSGERÜSTET · ' + weapon.key : 'AUSRÜSTEN · ' + weapon.key);
      equip.disabled = inv.weapon === weapon.id; equip.dataset.equip = weapon.id;
      equip.onclick = () => { equipWeapon(game, weapon.id); refresh(); }; actions.append(equip);
    }
    card.append(actions); return card;
  }));
  $('workshop-items').replaceChildren(...shopOffers(game).map(item => {
    const count = inv[item.id], sold = game.shop.sold.includes(item.id), cost = moduleCost(inv, item);
    const button = node('button'); button.dataset.item = item.id;
    button.append(node('span', item.name + ' · ' + count + '/' + item.max), node('small', item.description),
      node('small', count >= item.max ? 'Alle Stapel eingebaut.' : 'Nach Kauf: ' + (count + 1) + ' / ' + item.max + ' Stapel'),
      node('b', sold ? 'VERGRIFFEN' : count >= item.max ? 'MAXIMAL' : cost + ' ◈' + (inv.coins < cost ? '\n' + (cost - inv.coins) + ' fehlen' : '')));
    button.disabled = sold || count >= item.max || inv.coins < cost;
    button.onclick = () => { buyItem(game, item.id); refresh(); }; return button;
  }));
  $('build-stats').textContent = 'DEIN ANZUG · ' + game.player.health + '/' + maxHealth(inv) + ' Leben · '
    + game.player.shield + '/' + inv.armor + ' Schutz · +' + number(((1 + inv.power * .2) * damageBoost - 1) * 100) + '% Waffenschaden · −' + inv.loader * 12 + '% Ladezeit · −' + inv.filter * 15 + '% Strahlung';
  $('build-stacks').replaceChildren(...modules.filter(m => inv[m.id]).map(m => node('span', m.name + ' ×' + inv[m.id])));
  const available = hasModuleUpgrades(inv);
  $('workshop-reroll').textContent = available ? 'NEUE MODULE · ' + rerollCost(game) + ' ◈' : 'ALLE MODULE MAXIMAL';
  $('workshop-reroll').disabled = !available || inv.coins < rerollCost(game);
  $('workshop-reroll').onclick = () => { rerollShop(game); refresh(); };
  $('workshop-heal').textContent = '+4 LEBEN · 3 ◈';
  $('workshop-heal').disabled = inv.coins < 3 || game.player.health === maxHealth(inv);
  $('workshop-heal').onclick = () => { buyItem(game, 'heal'); refresh(); };
}

function renderNightwatch(game, refresh) {
  const tab = game.endless ? game.shop.tab || 'loadout' : 'loadout';
  $('workshop-tabs').hidden = !game.endless;
  $('mission-briefing').hidden = !game.endless;
  $('wave-forecast').hidden = !game.endless;
  $('nightwatch-briefing').hidden = !game.endless;
  $('sortie-planning').hidden = !game.endless || !!game.level.customArena?.mission.waves.length;
  $('wave-intel').hidden = !game.endless;
  $('workshop-loadout').hidden = tab !== 'loadout';
  $('construction').hidden = tab !== 'defense';
  $('research').hidden = tab !== 'research';
  if (!game.endless) return;
  const plan = wavePlan(game.endless.wave + 1, game.endless.nextContract, game.level);
  const briefing = $('mission-briefing');
  if (briefing.dataset.wave !== String(plan.wave)) briefing.open = false;
  briefing.dataset.wave = plan.wave;
  $('briefing-summary').textContent = 'WELLE ' + plan.wave + ' / ' + plan.name + ' · ' + plan.total + ' GEGNER';
  $('briefing-context').textContent = arenaForWave(plan.wave, game.level).name + ' · ' + conditionForWave(plan.wave, game.level).name
    + ' · ' + plan.contract.name + ' · ' + (plan.contract.id === 'silent' ? 0 : pulseStats(game).charges) + ' EMP';
  const warnings = [];
  if (plan.damage > 1) warnings.push(plan.damage + '-FACHER GEGNERSCHADEN');
  if (plan.rescueRequired) warnings.push('FUNKZIEL ERFORDERLICH');
  if (plan.contract.id !== 'steady') warnings.push(plan.contract.description);
  $('briefing-warning').textContent = warnings.join(' · ');
  $('briefing-warning').hidden = warnings.length === 0;
  renderSortie(game, plan, refresh);
  renderIntel(plan);
  const operation = operationPlan(plan.wave), arena = arenaForWave(plan.wave, game.level);
  $('wave-forecast').replaceChildren(node('strong', 'NÄCHSTE WELLE ' + plan.wave + ' / ' + plan.name + (plan.bonus ? ' · ' + plan.contract.name.toUpperCase() : '')),
    node('p', (arena.id !== arenaForWave(game.endless.wave, game.level).id ? 'VERLEGUNG → ' : 'STELLUNG / ') + arena.name.toUpperCase() + ' · ' + arena.description, 'arena-preview'),
    node('p', plan.total + ' Gegner · ' + (plan.eliteEvery ? 'Eliteeinheiten · ' : '') + plan.hint),
    node('small', 'Ab ' + plan.overloadAt + ' Sekunden Signalüberlastung. ' + (plan.authored ? '' : plan.wave >= 18 ? 'Brecher greifen gezielt Barrikaden an. Markiere sie mit V. ' : plan.wave >= 11 ? 'Sucherdrohnen verfolgen dich. ' : plan.wave >= 8 ? 'Störer blockieren Geschütze. ' : plan.wave >= 6 ? 'Schweißer reparieren Gegner. ' : '') + (plan.damage > 1 ? 'ALARMSTUFE ' + plan.damage + ': ' + plan.damage + '-facher Gegnerschaden.' : '')),
    node('p', (plan.rescueRequired ? 'EINSATZZIEL / ' : 'OPTIONAL / ') + operation.name + (operation.relayCount > 1 ? ' · beide Seitenrelais koppeln' : '') + ' · +' + operation.reward + ' Münzen · 1 Boot' + (plan.rescueRequired ? ' · Für den Wellenabschluss erforderlich' : ''), 'operation-preview'));
  if (plan.bonus) $('wave-forecast').append(node('p', plan.contract.name.toUpperCase() + ' · ' + plan.contract.description + ' +' + plan.bonus + ' Münzen nach dieser Welle.', 'contract-preview'));
  if (plan.authored) {
    const weather = conditionForWave(plan.wave, game.level), wave = game.level.customArena.mission.waves[plan.wave - 1];
    $('wave-forecast').append(node('p', 'WETTER / ' + weather.name + ' · ' + weather.description),
      node('p', 'EIGENER EINSATZ · Welle ' + plan.wave + ' von ' + game.level.customArena.mission.waves.length + '. Alle Baupläne stehen bereit; Käufe kosten Münzen.', 'operation-preview'));
    if (wave.message) $('wave-forecast').append(node('p', 'EINSATZLEITUNG / ' + wave.message));
  }
  renderBriefing(game);
  $('workshop-tabs').replaceChildren(...[['loadout', 'AUSRÜSTUNG', 'workshop-loadout'], ['defense', 'VERTEIDIGUNG', 'construction'], ['research', 'FORSCHUNG', 'research']].map(([id, label, panel]) => {
    const button = node('button', label); button.dataset.shopTab = id;
    button.setAttribute('aria-pressed', String(tab === id));
    button.onclick = () => {
      game.shop.tab = id; refresh();
      const overlay = $('workshop'), tabs = $('workshop-tabs');
      const inset = tabs.offsetHeight + parseFloat(getComputedStyle(overlay).paddingTop) + parseFloat(getComputedStyle(tabs).marginBottom);
      overlay.scrollTop += $(panel).getBoundingClientRect().top - overlay.getBoundingClientRect().top - inset;
      document.querySelector('[data-shop-tab="' + id + '"]').focus({ preventScroll: true });
    }; return button;
  }));
  const selected = game.defenses.find(site => site.id === game.shop.site) || game.defenses.find(site => site.id === 'west-tower');
  $('site-selectors').replaceChildren(...game.defenses.map(site => {
    const button = node('button'); button.dataset.site = site.id;
    button.append(node('strong', site.name), node('small', site.tier ? (site.kind === 'tower' ? towerStats(game, site).name + ' · ' + site.tier + '/5'
      : site.hp ? 'BARRIKADE · ' + site.hp + '/' + defenseHealth(site.tier) : 'DURCHBROCHEN') : 'FREIER BAUPLATZ'));
    button.classList.toggle('site-damaged', site.kind === 'wall' && site.tier > 0 && site.hp < defenseHealth(site.tier));
    button.style.left = ((site.x + 13) / game.level.width * 100) + '%';
    button.style.top = ((site.floor - 40) / 640 * 100) + '%';
    button.setAttribute('aria-pressed', String(site === selected));
    button.onclick = () => { game.shop.site = site.id; refresh(); }; return button;
  }));
  drawTacticalMap($('tactical-map'), game, selected);
  $('build-sites').replaceChildren(defenseCard(game, selected, refresh));
  $('research-items').replaceChildren(...research.map(item => {
    const count = game.endless.research[item.id], cost = researchCost(game, item);
    const locked = !upgradeUnlocked(game, item.unlock);
    const button = node('button', '', 'research-card'); button.dataset.research = item.id;
    button.append(node('strong', item.name + ' · ' + count + (Number.isFinite(item.max) ? '/' + item.max : ' · ∞')),
      node('span', item.description), node('b', locked ? 'NACH WELLE ' + item.unlock : count >= item.max ? 'MAXIMAL' : cost + ' ◈'));
    button.disabled = locked || count >= item.max || game.inventory.coins < cost;
    button.onclick = () => { buyResearch(game, item.id); refresh(); }; return button;
  }));
}
function renderIntel(plan) {
  const roster = waveRoster(plan), intel = $('wave-intel');
  if (intel.dataset.wave !== String(plan.wave)) intel.open = false;
  intel.dataset.wave = plan.wave;
  $('wave-intel-summary').textContent = 'GEGNERAUFKLÄRUNG / ' + plan.total + ' MASCHINEN · ' + roster.size + ' TYPEN';
  $('wave-intel-entries').replaceChildren(...enemyNotes(new Set(roster.keys())).map(({ kind, name, advice }) => {
    const entry = node('div'), title = node('dt', name), count = node('span', '×' + roster.get(kind));
    title.prepend(count); entry.append(title, node('dd', advice));
    return entry;
  }));
}
function renderSortie(game, plan, refresh) {
  const weather = conditionForWave(plan.wave, game.level);
  $('sortie-summary').textContent = 'EINSATZPLAN / ' + weather.name.toUpperCase() + ' · ' + plan.contract.name.toUpperCase();
  $('weather-forecast').textContent = weather.description;
  $('contract-options').replaceChildren(...contracts.map(contract => {
    const button = node('button', '', 'contract-choice'); button.dataset.contract = contract.id;
    button.setAttribute('aria-pressed', String(contract.id === plan.contract.id));
    const reward = contractReward(contract.id, plan.wave);
    button.append(node('strong', contract.name), node('span', contract.description),
      node('b', reward ? '+' + reward + ' MÜNZEN' : 'REGULÄRE BELOHNUNG'));
    button.disabled = contract.id !== 'steady' && game.endless.cleared < 3;
    button.onclick = () => {
      selectContract(game, contract.id); refresh();
      document.querySelector('[data-contract="' + contract.id + '"]').focus({ preventScroll: true });
    };
    return button;
  }));
}
function renderBriefing(game) {
  const state = game.endless, transmission = game.level.customArena?.mission.waves.length ? null : nightwatchTransmission(state.wave);
  const news = [];
  if (transmission) news.push('NEUER FUNK');
  if (state.operation?.complete) news.push('RETTUNGSANTWORT');
  const [speaker, message] = transmission || ['MIRA', 'Wir bleiben auf Sendung. Prüfe deine Verteidigung, bevor du den nächsten Angriff freigibst.'];
  const briefing = $('nightwatch-briefing');
  const opened = briefing.dataset.wave === String(state.wave) ? briefing.querySelector('details').open : !!transmission || state.operation?.complete;
  briefing.dataset.wave = state.wave;
  const summary = node('div', '', 'wave-report');
  if (state.report) {
    summary.append(node('span', 'LETZTE WELLE · ' + Math.round(state.report.time) + ' s'),
      node('span', '+' + state.report.reward + ' MÜNZEN'),
      node('span', state.report.operation ? '✓ FUNKAUFTRAG ERFÜLLT' : 'FUNKAUFTRAG VERPASST'));
    if (state.report.contractReward) summary.append(node('span', state.report.contract.toUpperCase() + ' · +' + state.report.contractReward + ' PRÄMIE'));
    if (state.report.coreReward) summary.append(node('span', '+1 BAUKERN GEBORGEN', 'core-reward'));
  }
  const outfit = skins.find(skin => skin.wave === state.wave);
  if (outfit && !game.level.customArena) {
    summary.append(node('span', 'OUTFIT VERFÜGBAR · ' + outfit.name.toUpperCase(), 'core-reward'));
    news.push('OUTFIT: ' + outfit.name.toUpperCase());
  }
  for (const type of turretTypes.filter(type => !game.level.customArena?.mission.waves.length && type.unlock > 0 && type.unlock === state.wave)) {
    summary.append(node('span', 'BAUPLAN GEBORGEN · ' + type.name.toUpperCase(), 'core-reward'));
    news.push('BAUPLAN: ' + type.name.toUpperCase());
  }
  $('briefing-news').textContent = news.join(' · ');
  $('briefing-news').hidden = news.length === 0;
  summary.append(node('span', state.rescued + (state.rescued === 1 ? ' BOOT ANGEKOMMEN' : ' BOOTE ANGEKOMMEN')), node('span', 'NÄCHSTE WELLE: ' + (state.nextContract === 'silent' ? 0 : pulseStats(game).charges) + ' × EMP'));
  const details = node('details'); details.open = opened;
  details.append(node('summary', 'FUNK AUS DER INSELSTATION / ' + speaker), node('p', message));
  if (state.operation?.complete) details.append(node('p', state.operation.boat + ' · ' + state.operation.reply, 'rescue-reply'));
  $('nightwatch-briefing').replaceChildren(summary, details);
}
function defenseCard(game, site, refresh) {
  const card = node('article', '', 'construction-card');
  const stats = site.kind === 'tower' ? towerStats(game, site) : null;
  const details = stats ? towerNumbers(stats)
    : site.hp + '/' + defenseHealth(site.tier) + ' Haltbarkeit' + (site.core ? ' · Stoßdämpfer −' + site.core + ' Schaden/Treffer (mindestens 1)' : '');
  card.append(node('h4', site.name + ' · ' + (stats?.name || 'Barrikade')),
    node('p', site.tier ? 'Stufe ' + site.tier + '/5 · ' + details : 'Freier Bauplatz'));
  if (site.tier < 5) card.append(node('p', (site.tier ? 'Nächste Stufe: ' : 'Nach dem Bau: ')
    + (stats ? towerNumbers(towerStats(game, { ...site, tier: site.tier + 1 })) : defenseHealth(site.tier + 1) + ' Haltbarkeit'), 'next-tier'));
  const actions = node('div', '', 'supply-actions');
  const buy = node('button', site.tier === 5 ? 'MAXIMAL' : (site.tier ? 'AUSBAUEN' : 'BAUEN') + ' · ' + defenseCost(site) + ' ◈');
  buy.dataset.build = site.id; buy.disabled = site.tier === 5 || game.inventory.coins < defenseCost(site);
  buy.onclick = () => { buildDefense(game, site.id); refresh(); }; actions.append(buy);
  if (site.kind === 'wall' && site.tier) {
    const repair = node('button', 'REPARIEREN · 3 ◈'); repair.dataset.repair = site.id;
    repair.disabled = site.hp === defenseHealth(site.tier) || game.inventory.coins < 3;
    repair.onclick = () => { buildDefense(game, site.id, true); refresh(); }; actions.append(repair);
  }
  card.append(actions);
  const upgrade = coreUpgrade(site), core = node('details', '', 'core-upgrade');
  core.open = site.core > 0 || (site.tier >= 3 && game.endless.cores > 0);
  core.append(node('summary', upgrade.name + ' · ' + site.core + '/3'), node('p', upgrade.description));
  const buyCore = node('button', site.core === 3 ? 'KERN VOLL ENTWICKELT' : 'KERN AUSBAUEN · 1 BAUKERN + ' + upgrade.cost + ' ◈');
  buyCore.dataset.core = site.id;
  buyCore.disabled = site.tier < 3 || (stats && !site.specialization) || site.core === 3 || game.endless.cores < 1 || game.inventory.coins < upgrade.cost;
  buyCore.onclick = () => { upgradeCore(game, site.id); refresh(); };
  core.append(buyCore, node('small', 'Ab Baustufe 3' + (stats ? ' mit Spezialisierung' : '') + '. Ein Baukern pro Leitwächter- oder Bastionwelle.' + (stats ? ' Kernstufen bleiben beim Umbau erhalten.' : ' Reparaturen erhalten die Stoßdämpfer.')));
  card.append(core);
  if (stats) {
    if (site.tier && site.specialization !== 'interceptor') {
      const label = node('label', 'ZIELPRIORITÄT', 'target-mode'), select = node('select');
      select.dataset.targetMode = site.id;
      select.append(...targetModes.map(mode => { const option = node('option', mode.name); option.value = mode.id; return option; }));
      select.value = site.targetMode || 'near';
      select.onchange = () => { setTargetMode(game, site.id, select.value); refresh(); document.querySelector('[data-target-mode="' + site.id + '"]').focus({ preventScroll: true }); };
      label.append(select); card.append(label, node('p', 'Ohne passendes Ziel feuert der Turm auf den nächsten Gegner. Eine Markierung mit V hat Vorrang.', 'shop-note'));
    }
    card.append(node('p', site.tier < 2 ? 'Spezialisierung ab Baustufe 2' : 'Spezialisierung / Umbau · 8 ◈'));
    for (const type of turretTypes) {
      const button = node('button', '', 'turret-choice'); button.dataset.specialize = site.id + ':' + type.id;
      button.append(node('strong', type.name + (site.specialization === type.id ? ' ✓' : '')), node('small', type.description),
        node('small', towerNumbers(towerStats(game, { ...site, tier: Math.max(2, site.tier), specialization: type.id }))));
      if (!upgradeUnlocked(game, type.unlock)) button.append(node('b', 'BAUPLAN NACH WELLE ' + type.unlock));
      button.disabled = site.tier < 2 || !upgradeUnlocked(game, type.unlock) || site.specialization === type.id || game.inventory.coins < 8;
      button.onclick = () => { specializeTower(game, site.id, type.id); refresh(); }; card.append(button);
    }
  }
  return card;
}
