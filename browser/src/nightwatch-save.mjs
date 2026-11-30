import { createGame } from './world.mjs';
import { nightwatch, wavePlan } from './endless.mjs';
import { modules, weapons, maxHealth, prepareShop } from './arsenal.mjs';
import { buildSites, defenseHealth, turretTypes, targetModes } from './defenses.mjs';
import { research } from './nightwatch-upgrades.mjs';
import { contracts } from './nightwatch-conditions.mjs';
import { applyArena } from './nightwatch-arenas.mjs';
import { operationPlan } from './nightwatch-ops.mjs';

export const nightwatchSaveKey = 'flucht-nightwatch-checkpoint';
const count = (value, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= 0 && value <= max;
const positiveTime = value => Number.isFinite(value) && value >= 0;

export function encodeNightwatch(game) {
  const state = game.endless;
  return JSON.stringify({ version: 1, wave: state.cleared, time: game.time, rescued: state.rescued, cores: state.cores,
    inventory: game.inventory, health: game.player.health, shield: game.player.shield, research: state.research,
    defenses: game.defenses.map(site => ({ id: site.id, tier: site.tier, hp: site.hp, core: site.core,
      specialization: site.specialization || null, targetMode: site.targetMode || 'near' })),
    nextContract: state.nextContract, lastContract: state.plan?.contract.id || 'steady', report: state.report || null,
    shop: { roll: game.shop.roll, sold: game.shop.sold }, journal: game.journal });
}

export function decodeNightwatch(text) {
  try {
    const saved = JSON.parse(text), inv = saved.inventory;
    if (saved.version !== 1 || !count(saved.wave) || !positiveTime(saved.time) || !count(saved.rescued, saved.wave)
      || !count(saved.cores, Math.floor(saved.wave / 5)) || !count(inv.coins)
      || !modules.every(item => count(inv[item.id], item.max))
      || !weapons.every(item => count(inv.weapons[item.id], 3)) || inv.weapons.revolver < 1
      || !weapons.some(item => item.id === inv.weapon && inv.weapons[item.id] > 0)
      || typeof inv.rescued !== 'boolean' || typeof inv.truth !== 'boolean'
      || !count(saved.health, maxHealth(inv)) || saved.health === 0 || !count(saved.shield, inv.armor)
      || !research.every(item => count(saved.research[item.id], item.max))
      || !contracts.some(item => item.id === saved.nextContract && (saved.wave >= 3 || item.id === 'steady'))
      || !contracts.some(item => item.id === saved.lastContract)) return null;
    if (!Array.isArray(saved.defenses) || saved.defenses.length !== buildSites.length
      || !saved.defenses.every((site, index) => site.id === buildSites[index].id && count(site.tier, 5)
        && count(site.hp, site.tier ? defenseHealth(site.tier) : 0) && count(site.core, 3)
        && (site.specialization === null || (buildSites[index].kind === 'tower' && site.tier >= 2
          && turretTypes.some(type => type.id === site.specialization)))
        && (!site.core || (site.tier >= 3 && (buildSites[index].kind === 'wall' || site.specialization)))
        && targetModes.some(mode => mode.id === site.targetMode))) return null;
    if (!count(saved.shop.roll) || !Array.isArray(saved.shop.sold) || saved.shop.sold.length > 3
      || !saved.shop.sold.every(id => modules.some(item => item.id === id))
      || !Array.isArray(saved.journal) || saved.journal.length > 40
      || !saved.journal.every(entry => typeof entry.speaker === 'string' && typeof entry.text === 'string')) return null;
    const report = saved.report;
    if (saved.wave && (!report || !positiveTime(report.time) || !count(report.reward) || !count(report.coreReward, 1)
      || !count(report.contractReward) || typeof report.operation !== 'boolean')) return null;
    const inventory = { coins: inv.coins, weapon: inv.weapon, rescued: inv.rescued, truth: inv.truth,
      weapons: Object.fromEntries(weapons.map(item => [item.id, inv.weapons[item.id]])),
      ...Object.fromEntries(modules.map(item => [item.id, inv[item.id]])) };
    const game = createGame(nightwatch, inventory), state = game.endless;
    game.time = saved.time; game.player.health = saved.health; game.player.shield = saved.shield;
    state.wave = state.cleared = saved.wave; state.rescued = saved.rescued; state.cores = saved.cores;
    state.arrivalAt = game.time - 5; state.elapsed = report?.time || 0;
    state.research = Object.fromEntries(research.map(item => [item.id, saved.research[item.id]]));
    state.nextContract = saved.nextContract;
    applyArena(game, saved.wave);
    if (saved.wave) {
      state.plan = wavePlan(saved.wave, saved.lastContract);
      state.report = { time: report.time, reward: report.reward, operation: report.operation,
        coreReward: report.coreReward, contractReward: report.contractReward, contract: state.plan.contract.name };
      state.operation = operationPlan(saved.wave);
      state.operation.complete = report.operation;
    }
    for (const [index, site] of saved.defenses.entries()) Object.assign(game.defenses[index], {
      tier: site.tier, hp: site.hp, core: site.core, specialization: site.specialization, targetMode: site.targetMode });
    game.journal = saved.journal.map(({ speaker, text }) => ({ speaker, text }));
    prepareShop(game, { x: 0, roll: saved.shop.roll, sold: [...saved.shop.sold] });
    return game;
  } catch { return null; }
}
